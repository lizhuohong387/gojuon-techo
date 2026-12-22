import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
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
import { StrokeAnimator } from './StrokeAnimator';
import { WritingCanvas } from './WritingCanvas';

interface HandwritingStudioProps {
  selectedPairId: string;
  selectedScript: KanaScript;
  onChangeTarget: (pairId: string, script: KanaScript) => void;
  masteredSet: Set<string>;
  onToggleMastered: (key: string) => void;
  theme: ThemeMode;
}

export const HandwritingStudio: React.FC<HandwritingStudioProps> = ({
  selectedPairId,
  selectedScript,
  onChangeTarget,
  masteredSet,
  onToggleMastered,
  theme,
}) => {
  const [showGrid, setShowGrid] = useState(true);
  const [showGuide, setShowGuide] = useState(true);

  const currentIdx = useMemo(() => {
    const idx = KANA_LIST.findIndex((k) => k.id === selectedPairId);
    return idx >= 0 ? idx : 0;
  }, [selectedPairId]);

  const currentPair = KANA_LIST[currentIdx];
  const currentChar = getCharFromPair(currentPair, selectedScript);
  const currentHex = getHexFromPair(currentPair, selectedScript);
  const currentKey = getKanaKey(selectedScript, currentPair.id);
  const isMastered = masteredSet.has(currentKey);
  const mnemonic = getMnemonicFromPair(currentPair, selectedScript);

  const handlePrev = () => {
    const prevIdx = (currentIdx - 1 + KANA_LIST.length) % KANA_LIST.length;
    onChangeTarget(KANA_LIST[prevIdx].id, selectedScript);
  };

  const handleNext = () => {
    const nextIdx = (currentIdx + 1) % KANA_LIST.length;
    onChangeTarget(KANA_LIST[nextIdx].id, selectedScript);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Character Switcher & Script Toggle */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-vermilion-soft dark:bg-vermilion-darkSoft border border-vermilion/25 flex items-center justify-center shrink-0">
              <span className="jp-text text-3xl font-bold text-vermilion">
                {currentChar}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold">
                  {currentPair.romaji}
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle">
                  {currentPair.rowLabel}・{currentIdx + 1} / {KANA_LIST.length}
                </span>
                <button
                  type="button"
                  onClick={() => speakJapanese(currentChar, 1.0)}
                  aria-label="播放發音"
                  className="min-h-[36px] min-w-[36px] px-2.5 rounded-xl bg-indigojp-soft dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark inline-flex items-center gap-1 text-xs font-semibold hover:opacity-90"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>發音</span>
                </button>
              </div>
              <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-1">
                KanjiVG 真實筆順示範 ＋ 高解析度防誤觸手寫練習板
              </p>
            </div>
          </div>

          {/* Script toggle + Prev/Next */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-paper-muted dark:bg-sumi-darkMuted p-1">
              {(['hiragana', 'katakana'] as KanaScript[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => onChangeTarget(currentPair.id, sc)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    selectedScript === sc
                      ? 'bg-paper-card dark:bg-sumi-darkCard text-vermilion shadow-sm'
                      : 'text-sumi-muted dark:text-sumi-darkSubtle'
                  }`}
                >
                  {sc === 'hiragana'
                    ? `平 ${currentPair.hiragana}`
                    : `片 ${currentPair.katakana}`}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="上一個假名"
                className="min-h-[44px] px-3 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-xs sm:text-sm font-medium flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>上一個</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="下一個假名"
                className="min-h-[44px] px-3 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-xs sm:text-sm font-medium flex items-center gap-1"
              >
                <span>下一個</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal quick strip of all 46 kana */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {KANA_LIST.map((pair) => {
            const ch = getCharFromPair(pair, selectedScript);
            const key = getKanaKey(selectedScript, pair.id);
            const active = pair.id === currentPair.id;
            const done = masteredSet.has(key);
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => onChangeTarget(pair.id, selectedScript)}
                className={`relative min-h-[44px] min-w-[44px] px-2 rounded-xl border text-center flex flex-col items-center justify-center shrink-0 transition-all ${
                  active
                    ? 'border-vermilion bg-vermilion text-white shadow-sm'
                    : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-indigojp/50'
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
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split Studio: Left = Stroke Animator & Info, Right = High-DPI Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Stroke Animation + Mnemonic + Travel Word */}
        <div className="lg:col-span-5 space-y-4">
          <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
            <h3 className="text-sm font-bold text-indigojp dark:text-indigojp-dark mb-3 flex items-center justify-between">
              <span>筆順示範（起筆編號 1, 2, 3…）</span>
              <span className="text-[11px] font-normal text-sumi-muted dark:text-sumi-darkSubtle">
                KanjiVG U+{currentHex.toUpperCase()}
              </span>
            </h3>

            <StrokeAnimator
              char={currentChar}
              hex={currentHex}
              showGrid={showGrid}
              showGuide={showGuide}
              onToggleGrid={() => setShowGrid((v) => !v)}
              onToggleGuide={() => setShowGuide((v) => !v)}
            />
          </section>

          {/* Memory Mnemonic & High-Frequency Travel Word */}
          <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery space-y-3">
            <div>
              <div className="text-xs font-semibold text-indigojp dark:text-indigojp-dark flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                記憶口訣
              </div>
              <p className="text-sm leading-relaxed">{mnemonic}</p>
            </div>

            <div className="pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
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
                className="min-h-[44px] min-w-[44px] rounded-xl bg-indigojp-soft dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark flex items-center justify-center shrink-0 hover:opacity-90"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: High-DPI Handwriting Canvas */}
        <section className="lg:col-span-7 bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-6 shadow-stationery flex flex-col items-center">
          <div className="w-full max-w-[380px] flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-sumi dark:text-sumi-darkText">
              手寫練習板
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="accent-vermilion w-4 h-4 rounded"
                />
                <span>米字格</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showGuide}
                  onChange={(e) => setShowGuide(e.target.checked)}
                  className="accent-vermilion w-4 h-4 rounded"
                />
                <span>描紅底圖</span>
              </label>
            </div>
          </div>

          <WritingCanvas
            char={currentChar}
            hex={currentHex}
            showGrid={showGrid}
            showGuide={showGuide}
            isDark={theme === 'dark'}
          />

          {/* Mastery Toggle Button */}
          <div className="w-full max-w-[380px] mt-4 pt-4 border-t border-paper-border dark:border-sumi-darkBorder">
            <button
              type="button"
              onClick={() => onToggleMastered(currentKey)}
              className={`min-h-[48px] w-full px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                isMastered
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                  : 'bg-indigojp hover:bg-indigojp-hover dark:bg-indigojp-dark dark:text-sumi-darkBg text-white shadow-sm'
              }`}
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>
                {isMastered
                  ? `已學會「${currentChar}」（點擊可取消標記）`
                  : `標記「${currentChar}」已學會`}
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
