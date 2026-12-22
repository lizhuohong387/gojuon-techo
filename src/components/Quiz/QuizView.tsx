import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Keyboard,
  PenTool,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { GOJUON_ROWS } from '../../data/kanaData';
import type {
  GojuonRowKey,
  KanaScript,
  MistakeRecord,
  QuizConfig,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
  QuizScopeMode,
  QuizScriptFilter,
} from '../../types';
import {
  buildCandidatePool,
  generateQuizQuestions,
} from '../../utils/quizGenerator';
import { SpeechAvailability, speakJapanese } from '../../utils/speech';
import { StrokeAnimator } from '../Practice/StrokeAnimator';

interface QuizViewProps {
  masteredSet: Set<string>;
  mistakes: Record<string, MistakeRecord>;
  speechStatus: SpeechAvailability;
  initialScopeMode?: QuizScopeMode;
  onRecordAnswer: (key: string, isCorrect: boolean) => void;
  onCompleteSession: () => void;
  onOpenPractice: (pairId: string, script: KanaScript) => void;
}

const ALL_ROW_KEYS: GojuonRowKey[] = GOJUON_ROWS.map((r) => r.key);

const QUESTION_TYPE_META: {
  id: QuizQuestionType;
  label: string;
  desc: string;
}[] = [
  { id: 'kana-to-romaji', label: '看假名選羅馬拼音', desc: '基礎辨認讀音' },
  { id: 'romaji-to-kana', label: '看羅馬拼音選假名', desc: '記憶字形對應' },
  { id: 'audio-to-kana', label: '聽音辨字', desc: '聆聽日語發音選出假名' },
  { id: 'travel-context', label: '旅遊單字情境辨識', desc: '包含易混淆假名實戰題' },
];

export const QuizView: React.FC<QuizViewProps> = ({
  masteredSet,
  mistakes,
  speechStatus,
  initialScopeMode,
  onRecordAnswer,
  onCompleteSession,
  onOpenPractice,
}) => {
  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [config, setConfig] = useState<QuizConfig>({
    scopeMode: initialScopeMode || 'rows',
    selectedRows: ['a', 'ka', 'sa', 'ta', 'na'],
    scriptFilter: 'hiragana',
    questionCount: 10,
    enabledTypes: ['kana-to-romaji', 'romaji-to-kana', 'audio-to-kana', 'travel-context'],
  });

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [sessionAnswers, setSessionAnswers] = useState<
    { question: QuizQuestion; isCorrect: boolean }[]
  >([]);
  const [replaySignal, setReplaySignal] = useState(0);

  useEffect(() => {
    if (initialScopeMode) {
      setConfig((prev) => ({ ...prev, scopeMode: initialScopeMode }));
    }
  }, [initialScopeMode]);

  const audioSupported = speechStatus !== 'unavailable';

  const candidateCount = useMemo(
    () => buildCandidatePool(config, masteredSet, mistakes).length,
    [config, masteredSet, mistakes]
  );

  const activeQuestion = questions[currentIndex];
  const isAnswered = selectedOptionId !== null;

  // Auto-play audio for audio-to-kana questions when question loads
  useEffect(() => {
    if (phase === 'playing' && activeQuestion && activeQuestion.type === 'audio-to-kana' && activeQuestion.audioText) {
      speakJapanese(activeQuestion.audioText, 0.95);
    }
  }, [phase, activeQuestion]);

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
      if (exists && prev.enabledTypes.length <= 1) return prev; // keep at least 1
      const next = exists
        ? prev.enabledTypes.filter((t) => t !== type)
        : [...prev.enabledTypes, type];
      return { ...prev, enabledTypes: next };
    });
  };

  const startQuiz = () => {
    const generated = generateQuizQuestions(
      config,
      masteredSet,
      mistakes,
      audioSupported
    );
    if (generated.length === 0) return;
    setQuestions(generated);
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setSessionAnswers([]);
    setPhase('playing');
  };

  const handleChooseOption = useCallback(
    (opt: QuizOption) => {
      if (!activeQuestion || selectedOptionId !== null) return;
      setSelectedOptionId(opt.id);
      onRecordAnswer(activeQuestion.targetKey, opt.isCorrect);
      setSessionAnswers((prev) => [
        ...prev,
        { question: activeQuestion, isCorrect: opt.isCorrect },
      ]);
      if (activeQuestion.audioText && audioSupported) {
        speakJapanese(activeQuestion.audioText, 1.0);
      }
    },
    [activeQuestion, selectedOptionId, onRecordAnswer, audioSupported]
  );

  const handleNext = useCallback(() => {
    if (!activeQuestion || selectedOptionId === null) return;
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOptionId(null);
    } else {
      onCompleteSession();
      setPhase('summary');
    }
  }, [activeQuestion, selectedOptionId, currentIndex, questions.length, onCompleteSession]);

  // Desktop keyboard shortcuts: 1-4 choose answer, Enter next, Space replay audio/animation
  useEffect(() => {
    if (phase !== 'playing' || !activeQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (['1', '2', '3', '4'].includes(e.key) && selectedOptionId === null) {
        const idx = parseInt(e.key, 10) - 1;
        const opt = activeQuestion.options[idx];
        if (opt) {
          e.preventDefault();
          handleChooseOption(opt);
        }
      } else if (e.key === 'Enter' && selectedOptionId !== null) {
        e.preventDefault();
        handleNext();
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
  }, [phase, activeQuestion, selectedOptionId, handleChooseOption, handleNext, audioSupported]);

  if (phase === 'setup') {
    const mistakeCount = Object.keys(mistakes).length;
    return (
      <div className="space-y-5">
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-6 shadow-stationery">
          <h2 className="text-xl sm:text-2xl font-bold tracking-wide">
            綜合小測驗設定
          </h2>
          <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
            自由挑選練習行別、字體與題型；答錯嘅假名會自動記錄到錯題本方便重點重溫。
          </p>

          {/* 1. Scope Mode */}
          <div className="mt-5">
            <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase tracking-wider">
              1. 測驗範圍模式
            </label>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'rows',
                    title: '自選行別',
                    desc: '複選 あ行～ん行 範圍',
                  },
                  {
                    id: 'confusable',
                    title: '專攻易混淆組合',
                    desc: 'シ/ツ、ソ/ン、わ/ね/れ 等',
                  },
                  {
                    id: 'mistakes-unmastered',
                    title: '未學會／錯題本',
                    desc: `優先出錯題（目前 ${mistakeCount} 題）`,
                  },
                ] as { id: QuizScopeMode; title: string; desc: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, scopeMode: m.id }))}
                  className={`min-h-[64px] p-3.5 rounded-xl border text-left transition-all ${
                    config.scopeMode === m.id
                      ? 'border-vermilion bg-vermilion-soft/70 dark:bg-vermilion-darkSoft ring-2 ring-vermilion/20'
                      : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-indigojp/40'
                  }`}
                >
                  <div className="text-sm font-bold">{m.title}</div>
                  <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                    {m.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Row checkboxes if scopeMode === 'rows' */}
          {config.scopeMode === 'rows' && (
            <div className="mt-4 p-3.5 rounded-xl bg-paper-muted/60 dark:bg-sumi-darkMuted/60 border border-paper-border/80 dark:border-sumi-darkBorder">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold">選擇行別（可複選）</span>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, selectedRows: ALL_ROW_KEYS }))
                    }
                    className="text-indigojp dark:text-indigojp-dark font-semibold hover:underline"
                  >
                    全選
                  </button>
                  <span className="opacity-40">|</span>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, selectedRows: ['a', 'ka'] }))
                    }
                    className="text-sumi-muted dark:text-sumi-darkSubtle hover:underline"
                  >
                    重設基礎
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {GOJUON_ROWS.map((row) => {
                  const checked = config.selectedRows.includes(row.key);
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => handleToggleRow(row.key)}
                      className={`min-h-[44px] min-w-[60px] px-3 rounded-xl text-sm font-semibold border transition-colors ${
                        checked
                          ? 'bg-indigojp text-white border-indigojp dark:bg-indigojp-dark dark:text-sumi-darkBg'
                          : 'bg-paper-card dark:bg-sumi-darkCard border-paper-border dark:border-sumi-darkBorder text-sumi-muted dark:text-sumi-darkSubtle'
                      }`}
                    >
                      <span className="jp-text">{row.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Script Filter & Question Count */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase tracking-wider">
                2. 假名字體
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
                    className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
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
              <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase tracking-wider">
                3. 測驗題數
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([5, 10, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, questionCount: cnt }))
                    }
                    className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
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

          {/* 4. Question Types */}
          <div className="mt-5">
            <label className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle uppercase tracking-wider">
              4. 題型選擇
            </label>
            {!audioSupported && (
              <div className="mt-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  偵測到目前瀏覽器缺少日語語音，已自動略過「聽音辨字」題型，改用視覺及情境題型進行測驗。
                </span>
              </div>
            )}
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUESTION_TYPE_META.filter(
                (t) => audioSupported || t.id !== 'audio-to-kana'
              ).map((t) => {
                const checked = config.enabledTypes.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleToggleType(t.id)}
                    className={`min-h-[56px] p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      checked
                        ? 'border-indigojp bg-indigojp-soft/70 dark:bg-indigojp-darkSoft'
                        : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">{t.label}</div>
                      <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
                        {t.desc}
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        checked
                          ? 'bg-indigojp border-indigojp text-white dark:bg-indigojp-dark dark:border-indigojp-dark dark:text-sumi-darkBg'
                          : 'border-paper-border dark:border-sumi-darkBorder'
                      }`}
                    >
                      {checked && <span className="text-xs font-bold">✓</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start Action */}
          <div className="mt-6 pt-4 border-t border-paper-border dark:border-sumi-darkBorder flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle flex items-center gap-2">
              <Keyboard className="w-4 h-4 hidden sm:block shrink-0" />
              <span>
                {candidateCount > 0
                  ? `符合條件題庫：${candidateCount} 個假名（電腦支援 1–4 選答、Enter 下一題、Space 重播）`
                  : '目前篩選條件未包含任何假名，請調整行別或範圍。'}
              </span>
            </div>

            <button
              type="button"
              disabled={candidateCount === 0}
              onClick={startQuiz}
              className="min-h-[48px] px-6 rounded-xl bg-vermilion hover:bg-vermilion-hover disabled:opacity-40 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors shrink-0"
            >
              <Play className="w-4 h-4" />
              <span>開始測驗（{config.questionCount} 題）</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'summary') {
    const correctCount = sessionAnswers.filter((a) => a.isCorrect).length;
    const accuracy = Math.round((correctCount / Math.max(1, sessionAnswers.length)) * 100);
    const wrongItems = sessionAnswers.filter((a) => !a.isCorrect);

    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-6 text-center shadow-stationery">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion text-2xl font-bold mb-3">
            {accuracy}%
          </div>
          <h2 className="text-2xl font-bold">測驗完成！</h2>
          <p className="text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
            本次答對 <strong className="text-sumi dark:text-sumi-darkText">{correctCount}</strong> / {sessionAnswers.length} 題
            {wrongItems.length > 0
              ? '，答錯嘅假名已自動加入錯題本。'
              : '，全對滿分，表現出色！'}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={startQuiz}
              className="min-h-[46px] px-5 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-sm font-semibold flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>同範圍再測一次</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="min-h-[46px] px-5 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-sm font-semibold"
            >
              重新調整題庫設定
            </button>
          </div>
        </section>

        {wrongItems.length > 0 && (
          <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
            <h3 className="text-base font-bold mb-3">本次錯題重溫（{wrongItems.length}）</h3>
            <div className="space-y-2.5">
              {wrongItems.map(({ question }) => {
                const [script, pairId] = question.targetKey.split(':') as [KanaScript, string];
                return (
                  <div
                    key={question.id}
                    className="p-3 rounded-xl bg-paper/80 dark:bg-sumi-darkBg/60 border border-paper-border dark:border-sumi-darkBorder flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion flex items-center justify-center shrink-0">
                        <span className="jp-text text-2xl font-bold">
                          {question.targetChar}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold">
                          {question.targetChar}（{question.targetRomaji}）
                        </div>
                        <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle line-clamp-2">
                          {question.explanation}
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

  // Playing phase
  if (!activeQuestion) return null;
  const progressPct = Math.round(((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100);
  const chosenOption = activeQuestion.options.find((o) => o.id === selectedOptionId);
  const isCurrentCorrect = chosenOption?.isCorrect ?? false;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Progress Header */}
      <div className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 shadow-stationery">
        <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
          <span className="font-semibold text-indigojp dark:text-indigojp-dark">
            第 {currentIndex + 1} / {questions.length} 題・{activeQuestion.promptTitle}
          </span>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="text-xs text-sumi-muted hover:text-vermilion font-medium"
          >
            退出測驗
          </button>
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
                  activeQuestion.type === 'kana-to-romaji'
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

        {/* 4 Options */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          {activeQuestion.options.map((opt, idx) => {
            let stateStyle =
              'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-indigojp/60';
            if (isAnswered) {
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
                disabled={isAnswered}
                onClick={() => handleChooseOption(opt)}
                className={`relative min-h-[68px] sm:min-h-[76px] p-3 rounded-2xl border text-center flex items-center justify-center transition-all active:scale-[0.98] ${stateStyle}`}
              >
                <span className="hidden sm:inline-flex absolute top-2 left-2.5 text-[11px] font-mono opacity-55">
                  {idx + 1}
                </span>
                <span
                  className={`font-bold ${
                    isKanaOpt
                      ? 'jp-text text-3xl sm:text-4xl'
                      : 'text-base sm:text-xl'
                  }`}
                >
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Instant Feedback Panel with Mini Stroke Order Preview */}
        {isAnswered && (
          <div
            className={`mt-5 p-4 rounded-2xl border flex flex-col sm:flex-row items-center gap-4 ${
              isCurrentCorrect
                ? 'border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30'
                : 'border-vermilion/40 bg-vermilion-soft/60 dark:bg-vermilion-darkSoft/70'
            }`}
          >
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

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 font-bold text-base">
                {isCurrentCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-300">答啱咗！</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-vermilion" />
                    <span className="text-vermilion">答錯咗，已加入錯題本</span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm text-sumi dark:text-sumi-darkText mt-1.5 leading-relaxed">
                {activeQuestion.explanation}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={handleNext}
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
                  重播筆順 (Space)
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
