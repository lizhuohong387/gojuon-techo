import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Gauge,
  Volume2,
} from 'lucide-react';
import { TRAVEL_CATEGORIES, TRAVEL_PHRASES } from '../../data/travelPhrases';
import type { TravelCategoryId } from '../../types';
import { SpeechAvailability, speakJapanese } from '../../utils/speech';

interface TravelCardsProps {
  speechStatus: SpeechAvailability;
}

export const TravelCards: React.FC<TravelCardsProps> = ({ speechStatus }) => {
  const [activeCategory, setActiveCategory] = useState<TravelCategoryId>('dining');
  const [maskChinese, setMaskChinese] = useState(false);
  const [maskJapanese, setMaskJapanese] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [speechError, setSpeechError] = useState<string | null>(null);

  const phrases = useMemo(
    () => TRAVEL_PHRASES.filter((p) => p.category === activeCategory),
    [activeCategory]
  );

  const handleSpeak = (text: string, rate: number) => {
    const res = speakJapanese(text, rate);
    if (!res.ok) {
      setSpeechError(
        '目前瀏覽器缺少日語（ja-JP）語音引擎，無法直接朗讀。建議於 iPhone（設定 → 輔助使用 → 朗讀內容 → 聲音 → 日文）、Android（文字轉語音輸出）或 Windows（設定 → 時間與語言 → 語音）下載日語語音。'
      );
    } else {
      setSpeechError(null);
    }
  };

  const toggleRevealCard = (id: string) => {
    setRevealedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      {/* Header + Category Tabs + Mask Controls */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wide">
              日本旅遊實用短句音訊卡
            </h2>
            <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
              附外來語片假名高亮拆解、港澳自然說法，以及 1.0x 原速／0.7x 慢速朗讀與遮罩自測。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMaskChinese((v) => !v);
                setRevealedCards({});
              }}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium border flex items-center gap-1.5 transition-colors ${
                maskChinese
                  ? 'border-vermilion bg-vermilion text-white'
                  : 'border-paper-border dark:border-sumi-darkBorder bg-paper-muted/70 dark:bg-sumi-darkMuted'
              }`}
            >
              {maskChinese ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>遮罩中文</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMaskJapanese((v) => !v);
                setRevealedCards({});
              }}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium border flex items-center gap-1.5 transition-colors ${
                maskJapanese
                  ? 'border-indigojp bg-indigojp text-white dark:bg-indigojp-dark dark:text-sumi-darkBg'
                  : 'border-paper-border dark:border-sumi-darkBorder bg-paper-muted/70 dark:bg-sumi-darkMuted'
              }`}
            >
              {maskJapanese ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>遮罩日文與拼音</span>
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {TRAVEL_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[54px] px-4 py-2.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-vermilion bg-vermilion-soft/75 dark:bg-vermilion-darkSoft ring-1 ring-vermilion/30'
                    : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-indigojp/40'
                }`}
              >
                <div className="text-sm font-bold">{cat.label}</div>
                <div className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                  {cat.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Speech Unavailable Notice */}
        {(speechStatus === 'unavailable' || speechError) && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/70 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5 leading-relaxed">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">未能使用日語語音朗讀：</strong>
              {speechError ||
                '目前裝置或瀏覽器尚未安裝日語（ja-JP）語音包，你仍可照常查看假名標註、外來語拆解及使用遮罩功能自測。'}
            </div>
          </div>
        )}
      </section>

      {/* Phrase Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {phrases.map((phrase) => {
          const isRevealed = Boolean(revealedCards[phrase.id]);
          const hideZh = maskChinese && !isRevealed;
          const hideJp = maskJapanese && !isRevealed;

          return (
            <article
              key={phrase.id}
              className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                {/* Chinese Meaning */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-sumi-muted dark:text-sumi-darkSubtle">
                      中文意思
                    </span>
                    {hideZh ? (
                      <button
                        type="button"
                        onClick={() => toggleRevealCard(phrase.id)}
                        className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-xs font-medium text-sumi-muted dark:text-sumi-darkSubtle flex items-center justify-center gap-1.5 border border-dashed border-paper-border dark:border-sumi-darkBorder"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>點擊顯示中文意思</span>
                      </button>
                    ) : (
                      <h3 className="text-base sm:text-lg font-bold mt-0.5 leading-snug">
                        {phrase.chinese}
                      </h3>
                    )}
                  </div>
                </div>

                {/* Japanese Original + Pure Kana + Romaji */}
                {hideJp ? (
                  <button
                    type="button"
                    onClick={() => toggleRevealCard(phrase.id)}
                    className="w-full min-h-[84px] px-4 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-xs font-medium text-sumi-muted dark:text-sumi-darkSubtle flex items-center justify-center gap-1.5 border border-dashed border-paper-border dark:border-sumi-darkBorder"
                  >
                    <Eye className="w-4 h-4" />
                    <span>點擊顯示日文原文、假名與羅馬拼音</span>
                  </button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-paper/90 dark:bg-sumi-darkBg/70 border border-paper-border/80 dark:border-sumi-darkBorder space-y-2">
                    <p className="jp-text text-lg sm:text-xl font-bold leading-relaxed">
                      {phrase.japanese}
                    </p>

                    {/* Pure Kana highlighting loanword katakana */}
                    <p className="jp-text text-sm sm:text-base leading-relaxed text-sumi-muted dark:text-sumi-darkSubtle">
                      {phrase.kanaSegments.map((seg, idx) =>
                        seg.isKatakana ? (
                          <mark
                            key={idx}
                            className="px-1.5 py-0.5 mx-0.5 rounded-md bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion font-bold"
                          >
                            {seg.text}
                          </mark>
                        ) : (
                          <span key={idx}>{seg.text}</span>
                        )
                      )}
                    </p>

                    <p className="text-xs sm:text-sm font-mono text-indigojp dark:text-indigojp-dark break-words">
                      {phrase.romaji}
                    </p>
                  </div>
                )}

                {/* Key Katakana Breakdown */}
                {phrase.katakanaBreakdown.length > 0 && !hideJp && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-vermilion">
                      重點片假名拆解
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {phrase.katakanaBreakdown.map((item) => (
                        <div
                          key={item.word}
                          className="px-2.5 py-1.5 rounded-xl bg-vermilion-soft/60 dark:bg-vermilion-darkSoft/70 border border-vermilion/20 text-xs"
                        >
                          <span className="jp-text font-bold text-vermilion">
                            {item.word}
                          </span>
                          <span className="mx-1.5 opacity-50">＝</span>
                          <span className="text-sumi-muted dark:text-sumi-darkSubtle">
                            {item.reading}
                          </span>
                          <span className="ml-1.5 font-semibold">
                            （{item.meaning}）
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {phrase.note && !hideZh && (
                  <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle leading-relaxed">
                    小貼士：{phrase.note}
                  </p>
                )}
              </div>

              {/* Audio Playback Buttons (Normal 1.0x & Slow 0.7x) */}
              <div className="pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSpeak(phrase.japanese, 1.0)}
                  className="min-h-[44px] flex-1 px-3 rounded-xl bg-indigojp hover:bg-indigojp-hover dark:bg-indigojp-dark dark:text-sumi-darkBg text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>原速朗讀 (1.0x)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSpeak(phrase.japanese, 0.7)}
                  className="min-h-[44px] flex-1 px-3 rounded-xl border border-indigojp/35 dark:border-indigojp-dark/40 bg-indigojp-soft/70 dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                >
                  <Gauge className="w-4 h-4" />
                  <span>慢速跟讀 (0.7x)</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
