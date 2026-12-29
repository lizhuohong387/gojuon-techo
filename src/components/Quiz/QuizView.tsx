import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  Grid2X2,
  Keyboard,
  PenTool,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { GOJUON_ROWS } from '../../data/kanaData';
import type {
  GojuonRowKey,
  HandwritingQuizItem,
  KanaScript,
  MatchingPairItem,
  MistakeRecord,
  QuizConfig,
  QuizMode,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
  QuizQuickLaunchId,
  QuizScopeMode,
  QuizScriptFilter,
  ThemeMode,
} from '../../types';
import {
  buildCandidatePool,
  generateHandwritingQuiz,
  generateMatchingRounds,
  generateQuizQuestions,
} from '../../utils/quizGenerator';
import { SpeechAvailability, speakJapanese } from '../../utils/speech';
import { StrokeAnimator } from '../Practice/StrokeAnimator';
import { UnifiedWritingPad } from '../Practice/UnifiedWritingPad';

interface QuizViewProps {
  masteredSet: Set<string>;
  mistakes: Record<string, MistakeRecord>;
  speechStatus: SpeechAvailability;
  autoAdvanceQuiz: boolean;
  onToggleAutoAdvance: () => void;
  quickLaunchRequest?: { id: QuizQuickLaunchId; nonce: number } | null;
  onConsumeQuickLaunch?: () => void;
  onRecordAnswer: (key: string, isCorrect: boolean, progressDelta?: number) => void;
  onCompleteSession: () => void;
  onOpenPractice: (pairId: string, script: KanaScript) => void;
  theme: ThemeMode;
}

const ALL_ROW_KEYS: GojuonRowKey[] = GOJUON_ROWS.map((r) => r.key);

const QUESTION_TYPE_META: {
  id: QuizQuestionType;
  label: string;
  desc: string;
}[] = [
  { id: 'kana-to-romaji', label: '看假名選拼音', desc: '快速四選一' },
  { id: 'romaji-to-kana', label: '看拼音選假名', desc: '強化字形辨認' },
  { id: 'type-romaji', label: '輸入羅馬拼音', desc: 'Tofugu 風，打啱即過' },
  { id: 'audio-to-kana', label: '聽音辨字', desc: '聆聽日語發音選出假名' },
  { id: 'travel-context', label: '旅遊情境辨識', desc: '含易混淆實戰題' },
];

interface SessionSummaryRecord {
  key: string;
  char: string;
  romaji: string;
  explanation: string;
  isCorrect: boolean;
}

function getStandardProgressDelta(
  type: QuizQuestionType,
  isCorrect: boolean
): number {
  if (!isCorrect) return -15;
  return type === 'type-romaji' ? 20 : 25;
}

function shuffleLocal<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizView: React.FC<QuizViewProps> = ({
  masteredSet,
  mistakes,
  speechStatus,
  autoAdvanceQuiz,
  onToggleAutoAdvance,
  quickLaunchRequest,
  onConsumeQuickLaunch,
  onRecordAnswer,
  onCompleteSession,
  onOpenPractice,
  theme,
}) => {
  const [phase, setPhase] = useState<'hub' | 'playing' | 'summary'>('hub');
  const [showCustomConfig, setShowCustomConfig] = useState(false);

  const [config, setConfig] = useState<QuizConfig>({
    mode: 'standard',
    scopeMode: 'rows',
    selectedRows: ['a', 'ka', 'sa', 'ta', 'na'],
    scriptFilter: 'hiragana',
    questionCount: 10,
    enabledTypes: [
      'kana-to-romaji',
      'romaji-to-kana',
      'type-romaji',
      'audio-to-kana',
      'travel-context',
    ],
  });

  // Active session state
  const [activeMode, setActiveMode] = useState<QuizMode>('standard');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [typedOutcome, setTypedOutcome] = useState<'correct' | 'wrong' | null>(null);
  const [replaySignal, setReplaySignal] = useState(0);

  // Matching game state
  const [matchingRounds, setMatchingRounds] = useState<MatchingPairItem[][]>([]);
  const [matchingRoundIdx, setMatchingRoundIdx] = useState(0);
  const [leftTiles, setLeftTiles] = useState<MatchingPairItem[]>([]);
  const [rightTiles, setRightTiles] = useState<MatchingPairItem[]>([]);
  const [selectedLeftKey, setSelectedLeftKey] = useState<string | null>(null);
  const [selectedRightKey, setSelectedRightKey] = useState<string | null>(null);
  const [matchedKeys, setMatchedKeys] = useState<Set<string>>(new Set());
  const [wrongPairFlash, setWrongPairFlash] = useState<{ left: string; right: string } | null>(null);
  const [lastMatchedGain, setLastMatchedGain] = useState<{
    char: string;
    romaji: string;
  } | null>(null);

  // Handwriting memory quiz state
  const [hwItems, setHwItems] = useState<HandwritingQuizItem[]>([]);
  const [hwIndex, setHwIndex] = useState(0);
  const [hwState, setHwState] = useState<'writing' | 'passed' | 'revealed'>('writing');
  const [hwLastOutcome, setHwLastOutcome] = useState<
    'clean' | 'failed' | 'revealed' | null
  >(null);

  const [sessionRecords, setSessionRecords] = useState<SessionSummaryRecord[]>([]);

  const autoAdvanceTimerRef = useRef<number | null>(null);
  const typingInputRef = useRef<HTMLInputElement | null>(null);
  const lastConsumedNonceRef = useRef<number>(0);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAutoAdvance, [clearAutoAdvance]);

  const audioSupported = speechStatus !== 'unavailable';
  const mistakeCount = Object.keys(mistakes).length;

  const candidateCount = useMemo(
    () => buildCandidatePool(config, masteredSet, mistakes).length,
    [config, masteredSet, mistakes]
  );

  const initMatchingRound = useCallback((round: MatchingPairItem[]) => {
    setLeftTiles(shuffleLocal(round));
    setRightTiles(shuffleLocal(round));
    setSelectedLeftKey(null);
    setSelectedRightKey(null);
    setMatchedKeys(new Set());
    setWrongPairFlash(null);
    setLastMatchedGain(null);
  }, []);

  const launchWithConfig = useCallback(
    (runCfg: QuizConfig) => {
      clearAutoAdvance();
      setConfig(runCfg);
      setActiveMode(runCfg.mode);
      setSessionRecords([]);

      if (runCfg.mode === 'matching') {
        const rounds = generateMatchingRounds(runCfg, masteredSet, mistakes);
        if (rounds.length === 0) return;
        setMatchingRounds(rounds);
        setMatchingRoundIdx(0);
        initMatchingRound(rounds[0]);
        setPhase('playing');
        return;
      }

      if (runCfg.mode === 'handwriting') {
        const items = generateHandwritingQuiz(runCfg, masteredSet, mistakes);
        if (items.length === 0) return;
        setHwItems(items);
        setHwIndex(0);
        setHwState('writing');
        setHwLastOutcome(null);
        setPhase('playing');
        return;
      }

      const generated = generateQuizQuestions(
        runCfg,
        masteredSet,
        mistakes,
        audioSupported
      );
      if (generated.length === 0) return;
      setQuestions(generated);
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setTypedInput('');
      setTypedOutcome(null);
      setPhase('playing');
    },
    [audioSupported, clearAutoAdvance, initMatchingRound, masteredSet, mistakes]
  );

  const launchPreset = useCallback(
    (presetId: QuizQuickLaunchId) => {
      if (presetId === 'daily-warmup') {
        launchWithConfig({
          mode: 'standard',
          scopeMode: 'rows',
          selectedRows: ALL_ROW_KEYS,
          scriptFilter: 'mixed',
          questionCount: 10,
          enabledTypes: ['kana-to-romaji', 'romaji-to-kana', 'audio-to-kana', 'travel-context'],
        });
      } else if (presetId === 'confusable-drill') {
        launchWithConfig({
          mode: 'standard',
          scopeMode: 'confusable',
          selectedRows: ALL_ROW_KEYS,
          scriptFilter: 'mixed',
          questionCount: 10,
          enabledTypes: ['kana-to-romaji', 'romaji-to-kana', 'travel-context'],
        });
      } else if (presetId === 'mistakes-rescue') {
        launchWithConfig({
          mode: 'standard',
          scopeMode: 'mistakes-unmastered',
          selectedRows: ALL_ROW_KEYS,
          scriptFilter: 'mixed',
          questionCount: 10,
          enabledTypes: ['kana-to-romaji', 'romaji-to-kana', 'type-romaji'],
        });
      } else if (presetId === 'type-romaji-sprint') {
        launchWithConfig({
          mode: 'standard',
          scopeMode: 'rows',
          selectedRows: ALL_ROW_KEYS,
          scriptFilter: 'hiragana',
          questionCount: 10,
          enabledTypes: ['type-romaji'],
        });
      } else if (presetId === 'matching-game') {
        launchWithConfig({
          mode: 'matching',
          scopeMode: 'rows',
          selectedRows: ALL_ROW_KEYS,
          scriptFilter: 'hiragana',
          questionCount: 10,
          enabledTypes: ['kana-to-romaji'],
        });
      } else if (presetId === 'handwriting-recall') {
        launchWithConfig({
          mode: 'handwriting',
          scopeMode: 'rows',
          selectedRows: ['a', 'ka', 'sa', 'ta', 'na'],
          scriptFilter: 'hiragana',
          questionCount: 5,
          enabledTypes: ['romaji-to-kana'],
        });
      }
    },
    [launchWithConfig]
  );

  // Support one-tap launch from TodayView home page
  useEffect(() => {
    if (
      quickLaunchRequest &&
      quickLaunchRequest.nonce !== lastConsumedNonceRef.current
    ) {
      lastConsumedNonceRef.current = quickLaunchRequest.nonce;
      launchPreset(quickLaunchRequest.id);
      onConsumeQuickLaunch?.();
    }
  }, [quickLaunchRequest, launchPreset, onConsumeQuickLaunch]);

  const activeQuestion = activeMode === 'standard' ? questions[currentIndex] : undefined;
  const isStandardAnswered =
    activeQuestion?.type === 'type-romaji'
      ? typedOutcome !== null
      : selectedOptionId !== null;

  // Auto-focus typing input or play audio when standard question changes
  useEffect(() => {
    if (phase !== 'playing' || activeMode !== 'standard' || !activeQuestion) return;
    if (activeQuestion.type === 'audio-to-kana' && activeQuestion.audioText) {
      speakJapanese(activeQuestion.audioText, 0.95);
    }
    if (activeQuestion.type === 'type-romaji') {
      window.setTimeout(() => typingInputRef.current?.focus(), 60);
    }
  }, [phase, activeMode, activeQuestion]);

  // Play prompt audio in handwriting recall
  const activeHwItem = activeMode === 'handwriting' ? hwItems[hwIndex] : undefined;
  useEffect(() => {
    if (phase === 'playing' && activeMode === 'handwriting' && activeHwItem && audioSupported) {
      speakJapanese(activeHwItem.char, 0.95);
    }
  }, [phase, activeMode, activeHwItem, audioSupported]);

  const advanceStandard = useCallback(() => {
    clearAutoAdvance();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOptionId(null);
      setTypedInput('');
      setTypedOutcome(null);
    } else {
      onCompleteSession();
      setPhase('summary');
    }
  }, [clearAutoAdvance, currentIndex, questions.length, onCompleteSession]);

  const finalizeStandardAnswer = useCallback(
    (q: QuizQuestion, isCorrect: boolean) => {
      onRecordAnswer(
        q.targetKey,
        isCorrect,
        getStandardProgressDelta(q.type, isCorrect)
      );
      setSessionRecords((prev) => [
        ...prev,
        {
          key: q.targetKey,
          char: q.targetChar,
          romaji: q.targetRomaji,
          explanation: q.explanation,
          isCorrect,
        },
      ]);
      if (q.audioText && audioSupported) {
        speakJapanese(q.audioText, 1.0);
      }
      if (isCorrect && autoAdvanceQuiz) {
        clearAutoAdvance();
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          advanceStandard();
        }, 680);
      }
    },
    [onRecordAnswer, audioSupported, autoAdvanceQuiz, clearAutoAdvance, advanceStandard]
  );

  const handleChooseOption = useCallback(
    (opt: QuizOption) => {
      if (!activeQuestion || selectedOptionId !== null) return;
      setSelectedOptionId(opt.id);
      finalizeStandardAnswer(activeQuestion, opt.isCorrect);
    },
    [activeQuestion, selectedOptionId, finalizeStandardAnswer]
  );

  const handleTypedChange = (rawVal: string) => {
    if (!activeQuestion || activeQuestion.type !== 'type-romaji' || typedOutcome !== null) {
      return;
    }
    const cleaned = rawVal.toLowerCase().replace(/[^a-z]/g, '');
    setTypedInput(cleaned);

    const accepted = activeQuestion.acceptedRomaji || [
      activeQuestion.targetRomaji.split(' ')[0].toLowerCase(),
    ];
    // Instant auto-accept on exact match (Tofugu / Real Kana fluid speed!)
    if (accepted.includes(cleaned)) {
      setTypedOutcome('correct');
      finalizeStandardAnswer(activeQuestion, true);
    }
  };

  const handleSubmitTyped = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeQuestion || activeQuestion.type !== 'type-romaji' || typedOutcome !== null) {
      return;
    }
    const val = typedInput.trim().toLowerCase();
    if (!val) return;
    const accepted = activeQuestion.acceptedRomaji || [
      activeQuestion.targetRomaji.split(' ')[0].toLowerCase(),
    ];
    const ok = accepted.includes(val);
    setTypedOutcome(ok ? 'correct' : 'wrong');
    finalizeStandardAnswer(activeQuestion, ok);
  };

  // Desktop keyboard shortcuts for standard quiz
  useEffect(() => {
    if (phase !== 'playing' || activeMode !== 'standard' || !activeQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Enter' && isStandardAnswered) {
          e.preventDefault();
          advanceStandard();
        }
        return;
      }

      if (
        ['1', '2', '3', '4'].includes(e.key) &&
        activeQuestion.type !== 'type-romaji' &&
        !isStandardAnswered
      ) {
        const opt = activeQuestion.options[parseInt(e.key, 10) - 1];
        if (opt) {
          e.preventDefault();
          handleChooseOption(opt);
        }
      } else if (e.key === 'Enter' && isStandardAnswered) {
        e.preventDefault();
        advanceStandard();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (activeQuestion.audioText && audioSupported) {
          speakJapanese(activeQuestion.audioText, 0.95);
        }
        setReplaySignal((s) => s + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    activeMode,
    activeQuestion,
    isStandardAnswered,
    handleChooseOption,
    advanceStandard,
    audioSupported,
  ]);

  // Matching tile click handler
  const resolveMatchAttempt = (leftKey: string, rightKey: string) => {
    const leftItem = leftTiles.find((t) => t.key === leftKey);
    const rightItem = rightTiles.find((t) => t.key === rightKey);
    if (!leftItem || !rightItem) return;

    const isMatch = leftKey === rightKey;
    if (isMatch) {
      if (audioSupported) speakJapanese(leftItem.char, 1.0);
      onRecordAnswer(leftItem.key, true, 20);
      setLastMatchedGain({ char: leftItem.char, romaji: leftItem.romaji });
      setSessionRecords((prev) => [
        ...prev,
        {
          key: leftItem.key,
          char: leftItem.char,
          romaji: leftItem.romaji,
          explanation: `${leftItem.char} 讀作 ${leftItem.romaji}`,
          isCorrect: true,
        },
      ]);

      const nextMatched = new Set(matchedKeys);
      nextMatched.add(leftKey);
      setMatchedKeys(nextMatched);
      setSelectedLeftKey(null);
      setSelectedRightKey(null);

      if (nextMatched.size >= leftTiles.length) {
        window.setTimeout(() => {
          if (matchingRoundIdx + 1 < matchingRounds.length) {
            const nextIdx = matchingRoundIdx + 1;
            setMatchingRoundIdx(nextIdx);
            initMatchingRound(matchingRounds[nextIdx]);
          } else {
            onCompleteSession();
            setPhase('summary');
          }
        }, 550);
      }
    } else {
      onRecordAnswer(leftItem.key, false, -15);
      setLastMatchedGain(null);
      setSessionRecords((prev) => [
        ...prev,
        {
          key: leftItem.key,
          char: leftItem.char,
          romaji: leftItem.romaji,
          explanation: `${leftItem.char} 正確讀音係 ${leftItem.romaji}（唔係 ${rightItem.romaji}）`,
          isCorrect: false,
        },
      ]);
      setWrongPairFlash({ left: leftKey, right: rightKey });
      window.setTimeout(() => {
        setWrongPairFlash(null);
        setSelectedLeftKey(null);
        setSelectedRightKey(null);
      }, 460);
    }
  };

  const handleTapLeftTile = (key: string) => {
    if (matchedKeys.has(key) || wrongPairFlash) return;
    if (selectedRightKey) {
      setSelectedLeftKey(key);
      resolveMatchAttempt(key, selectedRightKey);
    } else {
      setSelectedLeftKey((prev) => (prev === key ? null : key));
    }
  };

  const handleTapRightTile = (key: string) => {
    if (matchedKeys.has(key) || wrongPairFlash) return;
    if (selectedLeftKey) {
      setSelectedRightKey(key);
      resolveMatchAttempt(selectedLeftKey, key);
    } else {
      setSelectedRightKey((prev) => (prev === key ? null : key));
    }
  };

  // Handwriting quiz progression
  const advanceHw = useCallback(() => {
    clearAutoAdvance();
    if (hwIndex + 1 < hwItems.length) {
      setHwIndex((i) => i + 1);
      setHwState('writing');
      setHwLastOutcome(null);
    } else {
      onCompleteSession();
      setPhase('summary');
    }
  }, [clearAutoAdvance, hwIndex, hwItems.length, onCompleteSession]);

  const handleToggleRow = (rowKey: GojuonRowKey) => {
    setConfig((prev) => {
      const exists = prev.selectedRows.includes(rowKey);
      const nextRows = exists
        ? prev.selectedRows.filter((r) => r !== rowKey)
        : [...prev.selectedRows, rowKey];
      return { ...prev, selectedRows: nextRows };
    });
  };

  const handleToggleType = (type: QuizQuestionType) => {
    setConfig((prev) => {
      const exists = prev.enabledTypes.includes(type);
      if (exists && prev.enabledTypes.length <= 1) return prev;
      const next = exists
        ? prev.enabledTypes.filter((t) => t !== type)
        : [...prev.enabledTypes, type];
      return { ...prev, enabledTypes: next };
    });
  };

  // ==================== PHASE 1: HUB (ONE-TAP PRESETS + COLLAPSIBLE CUSTOM) ====================
  if (phase === 'hub') {
    const presets: {
      id: QuizQuickLaunchId;
      title: string;
      subtitle: string;
      badge?: string;
      accent: string;
      icon: React.ComponentType<{ className?: string }>;
    }[] = [
      {
        id: 'daily-warmup',
        title: '今日 5 分鐘熱身',
        subtitle: '平＋片混合 10 題・含旅遊情境',
        badge: '推薦',
        accent: 'bg-vermilion text-white',
        icon: Zap,
      },
      {
        id: 'matching-game',
        title: '配對消消樂',
        subtitle: 'Duolingo 風・假名配讀音連連看',
        badge: '新模式',
        accent: 'bg-indigojp text-white dark:bg-indigojp-dark dark:text-sumi-darkBg',
        icon: Grid2X2,
      },
      {
        id: 'type-romaji-sprint',
        title: '輸入羅馬拼音速刷',
        subtitle: 'Tofugu 風・打啱自動跳下一題',
        badge: '超快手感',
        accent: 'bg-emerald-700 text-white',
        icon: Keyboard,
      },
      {
        id: 'handwriting-recall',
        title: '手寫默寫挑戰',
        subtitle: '睇拼音憑記憶手寫 5 字＋筆順判定',
        badge: '記憶強化',
        accent: 'bg-amber-600 text-white',
        icon: PenTool,
      },
      {
        id: 'confusable-drill',
        title: '易混淆專攻地獄',
        subtitle: 'シ/ツ、ソ/ン、わ/ね/れ 精準辨別',
        accent: 'bg-paper-muted text-vermilion dark:bg-sumi-darkMuted',
        icon: Eye,
      },
      {
        id: 'mistakes-rescue',
        title: '錯題／未學會急救',
        subtitle:
          mistakeCount > 0
            ? `針對目前 ${mistakeCount} 個錯題優先出題`
            : '優先抽選尚未標記掌握的假名',
        badge: mistakeCount > 0 ? `${mistakeCount} 錯題` : undefined,
        accent: 'bg-vermilion-soft text-vermilion dark:bg-vermilion-darkSoft',
        icon: Flame,
      },
    ];

    return (
      <div className="space-y-4 sm:space-y-5">
        {/* Quick Start Hub Header */}
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-wide">
                綜合小測驗
              </h2>
              <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
                揀一張卡片即刻開波，唔使每次重設；答錯會自動存入錯題本。
              </p>
            </div>

            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-paper-muted/70 dark:bg-sumi-darkMuted text-xs font-semibold cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={autoAdvanceQuiz}
                onChange={onToggleAutoAdvance}
                className="accent-vermilion w-4 h-4 rounded"
              />
              <span>答啱自動跳下一題</span>
            </label>
          </div>

          {/* 6 One-Tap Preset Cards */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {presets.map((preset) => {
              const Icon = preset.icon;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => launchPreset(preset.id)}
                  className="group min-h-[82px] p-3.5 rounded-2xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-vermilion/60 hover:bg-paper-card dark:hover:bg-sumi-darkMuted text-left flex items-center gap-3.5 transition-all active:scale-[0.98] shadow-sm"
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${preset.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold">{preset.title}</span>
                      {preset.badge && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion font-semibold">
                          {preset.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5 leading-snug">
                      {preset.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Collapsible Custom Scope Builder */}
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl shadow-stationery overflow-hidden">
          <button
            type="button"
            onClick={() => setShowCustomConfig((v) => !v)}
            className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between text-left hover:bg-paper-muted/40 dark:hover:bg-sumi-darkMuted/40 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-4 h-4 text-indigojp dark:text-indigojp-dark" />
              <div>
                <h3 className="text-sm sm:text-base font-bold">進階自訂範圍與題型</h3>
                <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
                  自選行別（あ行～ん行）、平／片／混合、玩法模式與題數
                </p>
              </div>
            </div>
            {showCustomConfig ? (
              <ChevronUp className="w-5 h-5 text-sumi-muted shrink-0" />
            ) : (
              <ChevronDown className="w-5 h-5 text-sumi-muted shrink-0" />
            )}
          </button>

          {showCustomConfig && (
            <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-paper-border dark:border-sumi-darkBorder space-y-5">
              {/* Mode selector */}
              <div>
                <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase">
                  1. 測驗玩法
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'standard', label: '標準綜合題' },
                      { id: 'matching', label: '配對消消樂' },
                      { id: 'handwriting', label: '手寫默寫' },
                    ] as { id: QuizMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, mode: m.id }))}
                      className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border ${
                        config.mode === m.id
                          ? 'border-vermilion bg-vermilion text-white'
                          : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scope */}
              <div>
                <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase">
                  2. 出題範圍
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'rows', label: '自選行別' },
                      { id: 'confusable', label: '易混淆組合' },
                      { id: 'mistakes-unmastered', label: '未學會／錯題' },
                    ] as { id: QuizScopeMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, scopeMode: m.id }))}
                      className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border ${
                        config.scopeMode === m.id
                          ? 'border-indigojp bg-indigojp text-white dark:bg-indigojp-dark dark:text-sumi-darkBg'
                          : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {config.scopeMode === 'rows' && (
                  <div className="mt-3 p-3 rounded-xl bg-paper-muted/60 dark:bg-sumi-darkMuted/60 border border-paper-border/80 dark:border-sumi-darkBorder">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold">複選行別</span>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, selectedRows: ALL_ROW_KEYS }))
                          }
                          className="text-indigojp dark:text-indigojp-dark font-semibold"
                        >
                          全選
                        </button>
                        <span className="opacity-40">|</span>
                        <button
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, selectedRows: ['a', 'ka'] }))
                          }
                          className="text-sumi-muted"
                        >
                          基礎兩行
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {GOJUON_ROWS.map((row) => {
                        const checked = config.selectedRows.includes(row.key);
                        return (
                          <button
                            key={row.key}
                            type="button"
                            onClick={() => handleToggleRow(row.key)}
                            className={`min-h-[42px] min-w-[56px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold border ${
                              checked
                                ? 'bg-indigojp text-white border-indigojp dark:bg-indigojp-dark dark:text-sumi-darkBg'
                                : 'bg-paper-card dark:bg-sumi-darkCard border-paper-border dark:border-sumi-darkBorder text-sumi-muted'
                            }`}
                          >
                            <span className="jp-text">{row.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Script + Count */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase">
                    3. 假名字體
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'hiragana', label: '平假名' },
                        { id: 'katakana', label: '片假名' },
                        { id: 'mixed', label: '混合' },
                      ] as { id: QuizScriptFilter; label: string }[]
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({ ...prev, scriptFilter: item.id }))
                        }
                        className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border ${
                          config.scriptFilter === item.id
                            ? 'border-vermilion bg-vermilion text-white'
                            : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase">
                    4. 題數／規模
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {([5, 10, 20] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({ ...prev, questionCount: cnt }))
                        }
                        className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border ${
                          config.questionCount === cnt
                            ? 'border-vermilion bg-vermilion text-white'
                            : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60'
                        }`}
                      >
                        {cnt} 題
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Question types for standard mode */}
              {config.mode === 'standard' && (
                <div>
                  <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase">
                    5. 題型組合
                  </label>
                  {!audioSupported && (
                    <div className="mt-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>未偵測到日語語音，已自動略過聽音辨字題型。</span>
                    </div>
                  )}
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {QUESTION_TYPE_META.filter(
                      (t) => audioSupported || t.id !== 'audio-to-kana'
                    ).map((t) => {
                      const checked = config.enabledTypes.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleToggleType(t.id)}
                          className={`min-h-[52px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 ${
                            checked
                              ? 'border-indigojp bg-indigojp-soft/70 dark:bg-indigojp-darkSoft'
                              : 'border-paper-border dark:border-sumi-darkBorder opacity-65'
                          }`}
                        >
                          <div>
                            <div className="text-xs sm:text-sm font-semibold">{t.label}</div>
                            <div className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle">
                              {t.desc}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-indigojp dark:text-indigojp-dark">
                            {checked ? '✓' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
                  符合條件題庫：{candidateCount} 個假名
                </span>
                <button
                  type="button"
                  disabled={candidateCount === 0}
                  onClick={() => launchWithConfig(config)}
                  className="min-h-[46px] px-6 rounded-xl bg-vermilion hover:bg-vermilion-hover disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>開始自訂測驗</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ==================== PHASE 3: SUMMARY ====================
  if (phase === 'summary') {
    const correctCount = sessionRecords.filter((r) => r.isCorrect).length;
    const accuracy = Math.round(
      (correctCount / Math.max(1, sessionRecords.length)) * 100
    );
    const wrongMap = new Map<string, SessionSummaryRecord>();
    for (const r of sessionRecords) {
      if (!r.isCorrect && !wrongMap.has(r.key)) {
        wrongMap.set(r.key, r);
      }
    }
    const wrongItems = Array.from(wrongMap.values());

    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-6 text-center shadow-stationery">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion text-2xl font-bold mb-3">
            {accuracy}%
          </div>
          <h2 className="text-2xl font-bold">測驗完成！</h2>
          <p className="text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
            本次答對 <strong className="text-sumi dark:text-sumi-darkText">{correctCount}</strong> /{' '}
            {sessionRecords.length} 次作答
            {wrongItems.length > 0
              ? '，答錯嘅假名已自動加入錯題本。'
              : '，全對滿分，節奏超順！'}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => launchWithConfig(config)}
              className="min-h-[46px] px-5 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>再刷一輪</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('hub')}
              className="min-h-[46px] px-5 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-sm font-semibold"
            >
              返回測驗選單
            </button>
          </div>
        </section>

        {wrongItems.length > 0 && (
          <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
            <h3 className="text-base font-bold mb-3">本次錯題重溫（{wrongItems.length}）</h3>
            <div className="space-y-2.5">
              {wrongItems.map((item) => {
                const [script, pairId] = item.key.split(':') as [KanaScript, string];
                return (
                  <div
                    key={item.key}
                    className="p-3 rounded-xl bg-paper/80 dark:bg-sumi-darkBg/60 border border-paper-border dark:border-sumi-darkBorder flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion flex items-center justify-center shrink-0">
                        <span className="jp-text text-2xl font-bold">{item.char}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold">
                          {item.char}（{item.romaji}）
                        </div>
                        <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle line-clamp-2">
                          {item.explanation}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenPractice(pairId, script)}
                      className="min-h-[44px] px-3 rounded-xl border border-vermilion/40 text-vermilion hover:bg-vermilion-soft dark:hover:bg-vermilion-darkSoft text-xs font-semibold flex items-center gap-1 shrink-0"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <span>練寫</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ==================== PHASE 2A: MATCHING PAIRS GAME (DUOLINGO STYLE) ====================
  if (activeMode === 'matching') {
    const progressPct = Math.round(
      ((matchingRoundIdx + matchedKeys.size / Math.max(1, leftTiles.length)) /
        Math.max(1, matchingRounds.length)) *
        100
    );

    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 shadow-stationery">
          <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
            <span className="font-semibold text-indigojp dark:text-indigojp-dark">
              配對消消樂・第 {matchingRoundIdx + 1} / {matchingRounds.length} 回合
            </span>
            <button
              type="button"
              onClick={() => setPhase('hub')}
              className="text-xs text-sumi-muted hover:text-vermilion font-medium"
            >
              退出
            </button>
          </div>
          <div className="h-2 rounded-full bg-paper-muted dark:bg-sumi-darkMuted overflow-hidden">
            <div
              className="h-full bg-vermilion transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-6 shadow-stationery">
          <div className="min-h-[28px] mb-3 flex items-center justify-center">
            {lastMatchedGain ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="jp-text">{lastMatchedGain.char}</span>
                <span>({lastMatchedGain.romaji})</span>
                <span className="tabular-nums">+20%</span>
              </span>
            ) : (
              <p className="text-xs text-center text-sumi-muted dark:text-sumi-darkSubtle">
                點選左邊假名同右邊對應羅馬拼音即可配對消除
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {/* Left column: Kana */}
            <div className="space-y-2.5">
              {leftTiles.map((tile) => {
                const isMatched = matchedKeys.has(tile.key);
                const isSelected = selectedLeftKey === tile.key;
                const isWrong = wrongPairFlash?.left === tile.key;
                return (
                  <button
                    key={`L-${tile.key}`}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleTapLeftTile(tile.key)}
                    className={`w-full min-h-[60px] rounded-2xl border-2 flex items-center justify-center transition-all active:scale-[0.97] ${
                      isMatched
                        ? 'border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-700/45 dark:text-emerald-400/40 opacity-45'
                        : isWrong
                        ? 'border-vermilion bg-vermilion-soft text-vermilion dark:bg-vermilion-darkSoft'
                        : isSelected
                        ? 'border-indigojp bg-indigojp-soft dark:bg-indigojp-darkSoft ring-2 ring-indigojp/25'
                        : 'border-paper-border dark:border-sumi-darkBorder bg-paper/80 dark:bg-sumi-darkBg/70 hover:border-indigojp/50'
                    }`}
                  >
                    <span className="jp-text text-3xl font-bold">{tile.char}</span>
                  </button>
                );
              })}
            </div>

            {/* Right column: Romaji */}
            <div className="space-y-2.5">
              {rightTiles.map((tile) => {
                const isMatched = matchedKeys.has(tile.key);
                const isSelected = selectedRightKey === tile.key;
                const isWrong = wrongPairFlash?.right === tile.key;
                return (
                  <button
                    key={`R-${tile.key}`}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleTapRightTile(tile.key)}
                    className={`w-full min-h-[60px] rounded-2xl border-2 flex items-center justify-center transition-all active:scale-[0.97] ${
                      isMatched
                        ? 'border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-700/45 dark:text-emerald-400/40 opacity-45'
                        : isWrong
                        ? 'border-vermilion bg-vermilion-soft text-vermilion dark:bg-vermilion-darkSoft'
                        : isSelected
                        ? 'border-vermilion bg-vermilion-soft dark:bg-vermilion-darkSoft ring-2 ring-vermilion/25'
                        : 'border-paper-border dark:border-sumi-darkBorder bg-paper/80 dark:bg-sumi-darkBg/70 hover:border-vermilion/50'
                    }`}
                  >
                    <span className="text-xl font-bold tracking-wide">{tile.romaji}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ==================== PHASE 2B: HANDWRITING MEMORY RECALL ====================
  if (activeMode === 'handwriting' && activeHwItem) {
    const progressPct = Math.round(
      ((hwIndex + (hwState !== 'writing' ? 1 : 0)) / Math.max(1, hwItems.length)) * 100
    );

    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 shadow-stationery">
          <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
            <span className="font-semibold text-indigojp dark:text-indigojp-dark">
              手寫默寫挑戰・第 {hwIndex + 1} / {hwItems.length} 題
            </span>
            <button
              type="button"
              onClick={() => setPhase('hub')}
              className="text-xs text-sumi-muted hover:text-vermilion font-medium"
            >
              退出
            </button>
          </div>
          <div className="h-2 rounded-full bg-paper-muted dark:bg-sumi-darkMuted overflow-hidden">
            <div
              className="h-full bg-vermilion transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery flex flex-col items-center">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs px-2.5 py-1 rounded-full bg-indigojp-soft dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark font-semibold">
              {activeHwItem.script === 'hiragana' ? '請寫出平假名' : '請寫出片假名'}
            </span>
            <span className="text-3xl font-bold text-vermilion">{activeHwItem.romaji}</span>
            {audioSupported && (
              <button
                type="button"
                onClick={() => speakJapanese(activeHwItem.char, 0.95)}
                aria-label="播放發音"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-paper-muted dark:bg-sumi-darkMuted flex items-center justify-center"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <UnifiedWritingPad
            key={activeHwItem.id}
            char={activeHwItem.char}
            hex={activeHwItem.hex}
            mode={hwState === 'revealed' ? 'guided' : 'memory'}
            isDark={theme === 'dark'}
            showGrid
            showGuide={hwState === 'revealed'}
            onCompleteCharacter={(errs) => {
              if (hwState !== 'writing') return;
              const isClean = errs <= 2;
              setHwState('passed');
              setHwLastOutcome(isClean ? 'clean' : 'failed');
              onRecordAnswer(activeHwItem.key, isClean, isClean ? 40 : -15);
              setSessionRecords((prev) => [
                ...prev,
                {
                  key: activeHwItem.key,
                  char: activeHwItem.char,
                  romaji: activeHwItem.romaji,
                  explanation: `${activeHwItem.char}（${activeHwItem.romaji}）：${activeHwItem.mnemonic}`,
                  isCorrect: isClean,
                },
              ]);
              if (audioSupported) speakJapanese(activeHwItem.char, 1.0);
              if (isClean && autoAdvanceQuiz) {
                clearAutoAdvance();
                autoAdvanceTimerRef.current = window.setTimeout(advanceHw, 950);
              }
            }}
          />

          <div className="w-full max-w-[360px] mt-3 pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex items-center justify-between gap-2">
            {hwState === 'writing' ? (
              <button
                type="button"
                onClick={() => {
                  setHwState('revealed');
                  setHwLastOutcome('revealed');
                  onRecordAnswer(activeHwItem.key, false, -15);
                  setSessionRecords((prev) => [
                    ...prev,
                    {
                      key: activeHwItem.key,
                      char: activeHwItem.char,
                      romaji: activeHwItem.romaji,
                      explanation: `${activeHwItem.char}（${activeHwItem.romaji}）：${activeHwItem.mnemonic}`,
                      isCorrect: false,
                    },
                  ]);
                }}
                className="min-h-[44px] w-full rounded-xl border border-paper-border dark:border-sumi-darkBorder text-xs font-semibold text-sumi-muted hover:text-vermilion"
              >
                唔記得點寫？顯示標準字形（計入錯題本）
              </button>
            ) : (
              <div className="w-full space-y-2.5">
                {hwLastOutcome === 'clean' && (
                  <div className="p-2.5 rounded-xl border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>默寫過關！</span>
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-600/15 dark:bg-emerald-400/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-bold tabular-nums">
                      +40%
                    </span>
                  </div>
                )}
                {hwLastOutcome === 'failed' && (
                  <div className="p-2.5 rounded-xl border border-vermilion/40 bg-vermilion-soft/60 dark:bg-vermilion-darkSoft/70 flex items-center gap-1.5 text-xs font-semibold text-vermilion">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>筆順誤差較多，已加入錯題本以便重溫</span>
                  </div>
                )}
                <div className="p-2.5 rounded-xl bg-paper-muted/70 dark:bg-sumi-darkMuted text-xs leading-relaxed flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-vermilion shrink-0 mt-0.5" />
                  <span>
                    <strong className="jp-text text-sm">{activeHwItem.char}</strong>：
                    {activeHwItem.mnemonic}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={advanceHw}
                  className="min-h-[46px] w-full rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <span>{hwIndex + 1 < hwItems.length ? '下一題' : '查看成績'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  // ==================== PHASE 2C: STANDARD QUIZ (MC + TYPE ROMAJI + AUDIO + TRAVEL) ====================
  if (!activeQuestion) return null;
  const progressPct = Math.round(
    ((currentIndex + (isStandardAnswered ? 1 : 0)) / Math.max(1, questions.length)) * 100
  );
  const isCurrentCorrect =
    activeQuestion.type === 'type-romaji'
      ? typedOutcome === 'correct'
      : activeQuestion.options.find((o) => o.id === selectedOptionId)?.isCorrect ?? false;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Progress & Auto-Advance Header */}
      <div className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-3.5 sm:p-4 shadow-stationery">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-2">
          <span className="font-semibold text-indigojp dark:text-indigojp-dark truncate">
            第 {currentIndex + 1} / {questions.length} 題・{activeQuestion.promptTitle}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoAdvanceQuiz}
                onChange={onToggleAutoAdvance}
                className="accent-vermilion w-3.5 h-3.5"
              />
              <span className="hidden sm:inline">答啱自動下一題</span>
              <span className="sm:hidden">自動下一題</span>
            </label>
            <button
              type="button"
              onClick={() => {
                clearAutoAdvance();
                setPhase('hub');
              }}
              className="text-xs text-sumi-muted hover:text-vermilion font-medium"
            >
              退出
            </button>
          </div>
        </div>
        <div className="h-2 rounded-full bg-paper-muted dark:bg-sumi-darkMuted overflow-hidden">
          <div
            className="h-full bg-vermilion transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-5 sm:p-7 shadow-stationery">
        <div className="text-center">
          {activeQuestion.type === 'audio-to-kana' ? (
            <div className="py-3 flex flex-col items-center">
              <button
                type="button"
                onClick={() =>
                  activeQuestion.audioText && speakJapanese(activeQuestion.audioText, 0.95)
                }
                className="w-20 h-20 rounded-full bg-vermilion hover:bg-vermilion-hover text-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
                aria-label="播放題目發音"
              >
                <Volume2 className="w-9 h-9" />
              </button>
              <p className="text-base font-bold mt-3">{activeQuestion.promptMain}</p>
            </div>
          ) : activeQuestion.type === 'travel-context' ? (
            <div className="py-2">
              <p className="jp-text text-lg sm:text-xl font-bold leading-relaxed">
                {activeQuestion.promptMain}
              </p>
            </div>
          ) : (
            <div className="py-2 flex items-center justify-center gap-3">
              <span
                className={`font-bold leading-none ${
                  activeQuestion.type === 'kana-to-romaji' ||
                  activeQuestion.type === 'type-romaji'
                    ? 'jp-text text-6xl sm:text-7xl'
                    : 'text-5xl sm:text-6xl text-indigojp dark:text-indigojp-dark'
                }`}
              >
                {activeQuestion.promptMain}
              </span>
              {activeQuestion.audioText && audioSupported && (
                <button
                  type="button"
                  onClick={() => speakJapanese(activeQuestion.audioText!, 0.95)}
                  aria-label="播放發音"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-indigojp dark:text-indigojp-dark flex items-center justify-center hover:text-vermilion"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              )}
            </div>
          )}

          {activeQuestion.promptSub && (
            <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-2">
              {activeQuestion.promptSub}
            </p>
          )}
        </div>

        {/* Type Romaji Input OR 4 Options */}
        {activeQuestion.type === 'type-romaji' ? (
          <form onSubmit={handleSubmitTyped} className="mt-6 max-w-sm mx-auto space-y-3">
            <div className="flex items-stretch gap-2 w-full">
              <input
                ref={typingInputRef}
                type="text"
                value={typedInput}
                disabled={isStandardAnswered}
                onChange={(e) => handleTypedChange(e.target.value)}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                placeholder="輸入拼音（如 shi / tsu）"
                className={`flex-1 min-w-0 w-full min-h-[54px] px-3 sm:px-4 rounded-2xl border-2 text-center text-lg sm:text-xl font-bold tracking-wider bg-paper dark:bg-sumi-darkBg focus:outline-none transition-colors ${
                  typedOutcome === 'correct'
                    ? 'border-emerald-600 text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/40'
                    : typedOutcome === 'wrong'
                    ? 'border-vermilion text-vermilion bg-vermilion-soft/50 dark:bg-vermilion-darkSoft'
                    : 'border-paper-border dark:border-sumi-darkBorder focus:border-vermilion'
                }`}
              />
              {!isStandardAnswered && (
                <button
                  type="submit"
                  className="min-h-[54px] px-4 sm:px-5 rounded-2xl bg-indigojp hover:bg-indigojp-hover text-white text-sm font-semibold shrink-0 whitespace-nowrap"
                >
                  確定
                </button>
              )}
            </div>
            {!isStandardAnswered && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setTypedOutcome('wrong');
                    finalizeStandardAnswer(activeQuestion, false);
                  }}
                  className="text-xs text-sumi-muted hover:text-vermilion underline"
                >
                  唔記得？睇答案
                </button>
              </div>
            )}
          </form>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3">
            {activeQuestion.options.map((opt, idx) => {
              let stateStyle =
                'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-indigojp/60';
              if (isStandardAnswered) {
                if (opt.isCorrect) {
                  stateStyle =
                    'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200 ring-2 ring-emerald-500/25';
                } else if (opt.id === selectedOptionId) {
                  stateStyle =
                    'border-vermilion bg-vermilion-soft text-vermilion dark:bg-vermilion-darkSoft ring-2 ring-vermilion/25';
                } else {
                  stateStyle =
                    'border-paper-border/50 dark:border-sumi-darkBorder/50 opacity-50';
                }
              }

              const isKanaOpt = /[\u3040-\u30ff]/.test(opt.label) && opt.label.length <= 3;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isStandardAnswered}
                  onClick={() => handleChooseOption(opt)}
                  className={`relative min-h-[68px] sm:min-h-[76px] p-3 rounded-2xl border text-center flex items-center justify-center transition-all active:scale-[0.98] ${stateStyle}`}
                >
                  <span className="hidden sm:inline-flex absolute top-2 left-2.5 text-[11px] font-mono opacity-55">
                    {idx + 1}
                  </span>
                  <span
                    className={`font-bold ${
                      isKanaOpt ? 'jp-text text-3xl sm:text-4xl' : 'text-base sm:text-xl'
                    }`}
                  >
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Instant Feedback Banner: Compact when auto-advancing on correct; Full Stroke Preview when wrong or manual */}
        {isStandardAnswered && (
          <div
            className={`mt-5 p-4 rounded-2xl border flex flex-col sm:flex-row items-center gap-4 ${
              isCurrentCorrect
                ? 'border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30'
                : 'border-vermilion/40 bg-vermilion-soft/60 dark:bg-vermilion-darkSoft/70'
            }`}
          >
            {(!isCurrentCorrect || !autoAdvanceQuiz) && (
              <div className="shrink-0">
                <StrokeAnimator
                  char={activeQuestion.targetChar}
                  hex={activeQuestion.targetHex}
                  showGrid
                  showGuide
                  compact
                  autoPlay
                  replaySignal={replaySignal}
                />
              </div>
            )}

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start flex-wrap gap-2 font-bold text-base">
                {isCurrentCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-emerald-800 dark:text-emerald-300">
                      {autoAdvanceQuiz ? '答啱咗！即將跳往下一題…' : '答啱咗！'}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-600/15 dark:bg-emerald-400/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 tabular-nums">
                      +{getStandardProgressDelta(activeQuestion.type, true)}%
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-vermilion" />
                    <span className="text-vermilion">
                      正確係「{activeQuestion.targetChar} ({activeQuestion.targetRomaji})」，已加入錯題本
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm text-sumi dark:text-sumi-darkText mt-1.5 leading-relaxed">
                {activeQuestion.explanation}
              </p>

              {(!isCurrentCorrect || !autoAdvanceQuiz) && (
                <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={advanceStandard}
                    className="min-h-[44px] px-5 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>
                      {currentIndex + 1 < questions.length ? '下一題' : '查看測驗成績'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplaySignal((s) => s + 1)}
                    className="min-h-[44px] px-3 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard text-xs font-medium"
                  >
                    重播筆順
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
