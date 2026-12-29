import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  KANA_LIST,
  getCharFromPair,
  getHexFromPair,
  getKanaKey,
  getMnemonicFromPair,
} from '../../data/kanaData';
import type { KanaScript, ThemeMode } from '../../types';
import { speakJapanese } from '../../utils/speech';
import { UnifiedWritingPad, WritingPadMode } from './UnifiedWritingPad';

interface HandwritingStudioProps {
  selectedPairId: string;
  selectedScript: KanaScript;
  onChangeTarget: (pairId: string, script: KanaScript) => void;
  masteredSet: Set<string>;
  kanaProgress: Record<string, number>;
  onToggleMastered: (key: string) => void;
  onSetMastered: (key: string, mastered: boolean) => void;
  onAddKanaProgress: (key: string, delta: number) => void;
  onMarkPracticed?: (key: string) => void;
  theme: ThemeMode;
}

export const HandwritingStudio: React.FC<HandwritingStudioProps> = ({
  selectedPairId,
  selectedScript,
  onChangeTarget,
  masteredSet,
  kanaProgress,
  onToggleMastered,
  onSetMastered,
  onAddKanaProgress,
  theme,
}) => {
  const [padMode, setPadMode] = useState<Exclude<WritingPadMode, 'memory'>>('guided');
  const [showGrid, setShowGrid] = useState(true);
  const [showGuide, setShowGuide] = useState(true);
  const [showPicker, setShowPicker] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [completionGain, setCompletionGain] = useState<{
    delta: number;
    prevProgress: number;
    nextProgress: number;
  } | null>(null);

  const currentIdx = useMemo(() => {
    const idx = KANA_LIST.findIndex((k) => k.id === selectedPairId);
    return idx >= 0 ? idx : 0;
  }, [selectedPairId]);

  const currentPair = KANA_LIST[currentIdx];
  const currentChar = getCharFromPair(currentPair, selectedScript);
  const currentHex = getHexFromPair(currentPair, selectedScript);
  const currentKey = getKanaKey(selectedScript, currentPair.id);
  const currentProgress = Math.max(
    0,
    Math.min(100, kanaProgress[currentKey] ?? (masteredSet.has(currentKey) ? 100 : 0))
  );
  const isMastered = currentProgress >= 100 || masteredSet.has(currentKey);
  const mnemonic = getMnemonicFromPair(currentPair, selectedScript);

  useEffect(() => {
    setJustCompleted(false);
    setCompletionGain(null);
  }, [currentKey]);

  const goToIndex = (idx: number, script: KanaScript = selectedScript) => {
    const wrapped = (idx + KANA_LIST.length) % KANA_LIST.length;
    setJustCompleted(false);
    setCompletionGain(null);
    onChangeTarget(KANA_LIST[wrapped].id, script);
  };

  const handleMasterAndNext = () => {
    onSetMastered(currentKey, true);
    goToIndex(currentIdx + 1);
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Top Control Strip (designed so mobile fits Pad in first viewport!) */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-3 sm:p-4 shadow-stationery">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => speakJapanese(currentChar, 1.0)}
              className="w-12 h-12 rounded-xl bg-vermilion-soft dark:bg-vermilion-darkSoft border border-vermilion/25 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
              title="點擊播放發音"
            >
              <span className="jp-text text-3xl font-bold text-vermilion leading-none">
                {currentChar}
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-lg sm:text-xl font-bold leading-none">
                  {currentPair.romaji}
                </h2>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle">
                  {currentPair.rowLabel}・{currentIdx + 1}/{KANA_LIST.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => speakJapanese(currentChar, 1.0)}
                className="mt-1 text-xs font-medium text-indigojp dark:text-indigojp-dark inline-flex items-center gap-1 hover:underline"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>點字發音</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Script Quick Switch */}
            <div className="inline-flex rounded-xl bg-paper-muted dark:bg-sumi-darkMuted p-0.5">
              {(['hiragana', 'katakana'] as KanaScript[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => {
                    setJustCompleted(false);
                    setCompletionGain(null);
                    onChangeTarget(currentPair.id, sc);
                  }}
                  className={`min-h-[38px] px-2.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedScript === sc
                      ? 'bg-paper-card dark:bg-sumi-darkCard text-vermilion shadow-sm'
                      : 'text-sumi-muted dark:text-sumi-darkSubtle'
                  }`}
                >
                  {sc === 'hiragana' ? `平 ${currentPair.hiragana}` : `片 ${currentPair.katakana}`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowPicker((v) => !v)}
              aria-label="展開快速選字列"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-paper-border dark:border-sumi-darkBorder flex items-center justify-center text-sumi-muted hover:text-sumi"
              title="展開全部假名快選"
            >
              {showPicker ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Current Kana Proficiency Progress Bar */}
        <div className="mt-2.5 pt-2 border-t border-paper-border/70 dark:border-sumi-darkBorder/70 flex items-center gap-2.5">
          <span
            className={`text-[11px] font-bold shrink-0 tabular-nums ${
              currentProgress >= 100
                ? 'text-vermilion'
                : currentProgress > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-sumi-muted dark:text-sumi-darkSubtle'
            }`}
          >
            熟練度 {currentProgress}%
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-paper-border/80 dark:bg-sumi-darkBorder overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                currentProgress >= 100 ? 'bg-vermilion' : 'bg-amber-400'
              }`}
              style={{
                width:
                  currentProgress > 0 ? `${Math.max(6, currentProgress)}%` : '0%',
              }}
            />
          </div>
          {currentProgress >= 100 && (
            <span className="text-[11px] font-semibold text-vermilion inline-flex items-center gap-0.5 shrink-0">
              <Check className="w-3 h-3 stroke-[2.5]" />
              <span>已掌握</span>
            </span>
          )}
        </div>

        {/* Collapsible 46-kana strip (keeps mobile first screen clean!) */}
        {showPicker && (
          <div className="mt-3 pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {KANA_LIST.map((pair, idx) => {
              const ch = getCharFromPair(pair, selectedScript);
              const key = getKanaKey(selectedScript, pair.id);
              const active = pair.id === currentPair.id;
              const prog = kanaProgress[key] ?? (masteredSet.has(key) ? 100 : 0);
              const done = prog >= 100;
              const inProgress = prog > 0 && prog < 100;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => {
                    goToIndex(idx);
                    setShowPicker(false);
                  }}
                  className={`relative min-h-[44px] min-w-[44px] px-2 rounded-xl border text-center flex flex-col items-center justify-center shrink-0 transition-all ${
                    active
                      ? 'border-vermilion bg-vermilion text-white shadow-sm'
                      : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60'
                  }`}
                >
                  <span className="jp-text text-base font-bold leading-none">{ch}</span>
                  <span
                    className={`text-[10px] mt-0.5 leading-none ${
                      active ? 'text-white/85' : 'text-sumi-muted dark:text-sumi-darkSubtle'
                    }`}
                  >
                    {pair.romaji.split(' ')[0]}
                  </span>
                  {done && !active && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-vermilion" />
                  )}
                  {inProgress && !active && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Layout: Unified Pad Front & Center (Mobile: 1-Screen; Desktop: Pad + Side Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Primary: Unified Single-Canvas Pad */}
        <section className="lg:col-span-7 bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-3.5 sm:p-5 shadow-stationery flex flex-col items-center">
          {/* Guided vs Free Mode Segmented Switch */}
          <div className="w-full max-w-[360px] mb-3 grid grid-cols-2 p-1 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted">
            <button
              type="button"
              onClick={() => {
                setPadMode('guided');
                setJustCompleted(false);
                setCompletionGain(null);
              }}
              className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                padMode === 'guided'
                  ? 'bg-paper-card dark:bg-sumi-darkCard text-vermilion shadow-sm'
                  : 'text-sumi-muted dark:text-sumi-darkSubtle'
              }`}
            >
              智慧逐筆引導
            </button>
            <button
              type="button"
              onClick={() => {
                setPadMode('free');
                setJustCompleted(false);
                setCompletionGain(null);
              }}
              className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                padMode === 'free'
                  ? 'bg-paper-card dark:bg-sumi-darkCard text-indigojp dark:text-indigojp-dark shadow-sm'
                  : 'text-sumi-muted dark:text-sumi-darkSubtle'
              }`}
            >
              自由臨摹模式
            </button>
          </div>

          <UnifiedWritingPad
            char={currentChar}
            hex={currentHex}
            mode={padMode}
            isDark={theme === 'dark'}
            showGrid={showGrid}
            showGuide={showGuide}
            onToggleGrid={() => setShowGrid((v) => !v)}
            onToggleGuide={() => setShowGuide((v) => !v)}
            onCompleteCharacter={() => {
              const delta = 35;
              const nextProgress = Math.min(100, currentProgress + delta);
              setJustCompleted(true);
              setCompletionGain({
                delta,
                prevProgress: currentProgress,
                nextProgress,
              });
              onAddKanaProgress(currentKey, delta);
              speakJapanese(currentChar, 1.0);
            }}
          />

          {/* Motivating Proficiency Gain Pill */}
          {completionGain && (
            <div
              className={`w-full max-w-[360px] mt-2.5 px-3 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                completionGain.nextProgress >= 100
                  ? 'bg-vermilion-soft dark:bg-vermilion-darkSoft border-vermilion/30 text-vermilion'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300/70 dark:border-amber-700/60 text-amber-800 dark:text-amber-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">
                {completionGain.nextProgress >= 100
                  ? completionGain.prevProgress < 100
                    ? `熟練度 +${completionGain.delta}%・已滿 100% 完全掌握！`
                    : '已滿 100% 完全掌握！'
                  : `熟練度 +${completionGain.delta}% → ${completionGain.nextProgress}%`}
              </span>
            </div>
          )}

          {/* Thumb Navigation & One-Tap Master → Next Bar */}
          <div className="w-full max-w-[360px] mt-3 pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToIndex(currentIdx - 1)}
              aria-label="上一個假名"
              className="min-h-[46px] min-w-[46px] rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted flex items-center justify-center shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {justCompleted || !isMastered ? (
              <button
                type="button"
                onClick={handleMasterAndNext}
                className={`min-h-[46px] flex-1 px-3 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-[0.98] ${
                  justCompleted
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-vermilion hover:bg-vermilion-hover'
                }`}
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>學會 → 下一個</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setJustCompleted(false);
                  setCompletionGain(null);
                  onToggleMastered(currentKey);
                }}
                className="min-h-[46px] flex-1 px-3 rounded-xl border border-emerald-600/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>已掌握（點此取消）</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => goToIndex(currentIdx + 1)}
              aria-label="下一個假名"
              className="min-h-[46px] min-w-[46px] rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted flex items-center justify-center shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* Secondary: Compact Memory Mnemonic & High-Frequency Travel Word */}
        <aside className="lg:col-span-5 space-y-3">
          <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 shadow-stationery space-y-3">
            <div>
              <div className="text-xs font-semibold text-indigojp dark:text-indigojp-dark flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                記憶口訣
              </div>
              <p className="text-sm leading-relaxed">{mnemonic}</p>
            </div>

            <div className="pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle">
                  旅遊高頻單字
                </div>
                <div className="flex items-baseline gap-2 flex-wrap mt-0.5">
                  <span className="jp-text text-lg font-bold">
                    {currentPair.travelWord.word}
                  </span>
                  <span className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
                    {currentPair.travelWord.romaji}
                  </span>
                </div>
                <div className="text-sm font-medium text-vermilion mt-0.5">
                  {currentPair.travelWord.meaning}
                </div>
              </div>
              <button
                type="button"
                onClick={() => speakJapanese(currentPair.travelWord.word, 0.9)}
                aria-label="朗讀旅遊單字"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-indigojp-soft dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark flex items-center justify-center shrink-0"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>
          </section>

          <div className="p-3.5 rounded-2xl bg-paper-muted/70 dark:bg-sumi-darkMuted/60 border border-paper-border/80 dark:border-sumi-darkBorder text-xs text-sumi-muted dark:text-sumi-darkSubtle leading-relaxed">
            <strong className="text-sumi dark:text-sumi-darkText">小貼士：</strong>
            喺「智慧逐筆引導」模式下，寫完一筆啱方向會自動亮起下一筆；想睇完整動態筆順直接點畫布下方嘅「播筆順」即可喺同一格預覽。
          </div>
        </aside>
      </div>
    </div>
  );
};
