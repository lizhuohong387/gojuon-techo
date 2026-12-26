import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Gauge,
  Layers,
  List,
  Pause,
  Play,
  Repeat,
  RotateCw,
  Volume2,
} from 'lucide-react';
import { TRAVEL_CATEGORIES, TRAVEL_PHRASES } from '../../data/travelPhrases';
import type { TravelCategoryId } from '../../types';
import {
  SpeechAvailability,
  speakJapanese,
  stopSpeaking,
} from '../../utils/speech';

interface TravelCardsProps {
  speechStatus: SpeechAvailability;
}

type FilterCategory = 'all' | TravelCategoryId;

export const TravelCards: React.FC<TravelCardsProps> = ({ speechStatus }) => {
  const [viewMode, setViewMode] = useState<'flashcard' | 'list'>('flashcard');
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');
  const [promptDir, setPromptDir] = useState<'zh-to-jp' | 'jp-to-zh'>('zh-to-jp');

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [autoPlayLoop, setAutoPlayLoop] = useState(false);
  const [autoPlayRate, setAutoPlayRate] = useState<1.0 | 0.7>(1.0);

  // List view mask state
  const [maskChinese, setMaskChinese] = useState(false);
  const [maskJapanese, setMaskJapanese] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [speechError, setSpeechError] = useState<string | null>(null);

  const touchStartXRef = useRef<number | null>(null);
  const loopTimerRef = useRef<number | null>(null);

  const phrases = useMemo(() => {
    if (activeCategory === 'all') return TRAVEL_PHRASES;
    return TRAVEL_PHRASES.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  // Keep cardIndex valid when changing category
  useEffect(() => {
    setCardIndex(0);
    setFlipped(false);
  }, [activeCategory]);

  const stopAutoLoop = useCallback(() => {
    setAutoPlayLoop(false);
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    stopSpeaking();
  }, []);

  useEffect(() => {
    return () => {
      if (loopTimerRef.current !== null) {
        window.clearTimeout(loopTimerRef.current);
      }
      stopSpeaking();
    };
  }, []);

  const handleSpeak = useCallback((text: string, rate: number, onEnd?: () => void) => {
    const res = speakJapanese(text, rate, onEnd);
    if (!res.ok) {
      setSpeechError(
        '目前瀏覽器缺少日語（ja-JP）語音引擎，無法直接朗讀。建議於 iPhone（設定 → 輔助使用 → 朗讀內容 → 聲音 → 日文）、Android（文字轉語音輸出）或 Windows（設定 → 時間與語言 → 語音）下載日語語音。'
      );
      return false;
    }
    setSpeechError(null);
    return true;
  }, []);

  // Continuous shadowing auto-play effect
  useEffect(() => {
    if (!autoPlayLoop || viewMode !== 'flashcard' || phrases.length === 0) {
      return;
    }

    const current = phrases[cardIndex % phrases.length];
    if (!current) return;

    let cancelled = false;
    setFlipped(true);

    const scheduleNext = () => {
      if (cancelled) return;
      loopTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        setCardIndex((prev) => (prev + 1) % phrases.length);
      }, 2200);
    };

    const ok = handleSpeak(current.japanese, autoPlayRate, scheduleNext);
    if (!ok) {
      setAutoPlayLoop(false);
    }

    return () => {
      cancelled = true;
      if (loopTimerRef.current !== null) {
        window.clearTimeout(loopTimerRef.current);
        loopTimerRef.current = null;
      }
      stopSpeaking();
    };
  }, [autoPlayLoop, cardIndex, phrases, autoPlayRate, viewMode, handleSpeak]);

  const currentCard = phrases[cardIndex % Math.max(1, phrases.length)];

  const goPrevCard = () => {
    setFlipped(false);
    setCardIndex((i) => (i - 1 + phrases.length) % phrases.length);
  };

  const goNextCard = () => {
    setFlipped(false);
    setCardIndex((i) => (i + 1) % phrases.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 48) {
      if (dx < 0) goNextCard();
      else goPrevCard();
    }
  };

  const toggleRevealCard = (id: string) => {
    setRevealedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const categoryLabelMap: Record<TravelCategoryId, string> = {
    dining: '餐廳點餐與結帳',
    transport: '交通與問路',
    shopping: '購物與便利店',
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header + View Mode Switch + Category Pills */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wide">
              日本旅遊實用短句
            </h2>
            <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
              單手通勤閃卡翻面、支援左右滑動與連續跟讀播放，亦可切換全部清單速查。
            </p>
          </div>

          {/* Flashcard vs List toggle */}
          <div className="inline-flex p-1 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('flashcard')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'flashcard'
                  ? 'bg-paper-card dark:bg-sumi-darkCard text-vermilion shadow-sm'
                  : 'text-sumi-muted dark:text-sumi-darkSubtle'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>通勤閃卡</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopAutoLoop();
                setViewMode('list');
              }}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'list'
                  ? 'bg-paper-card dark:bg-sumi-darkCard text-indigojp dark:text-indigojp-dark shadow-sm'
                  : 'text-sumi-muted dark:text-sumi-darkSubtle'
              }`}
            >
              <List className="w-4 h-4" />
              <span>全部清單</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold border shrink-0 transition-colors ${
              activeCategory === 'all'
                ? 'border-vermilion bg-vermilion text-white'
                : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60'
            }`}
          >
            全部 ({TRAVEL_PHRASES.length})
          </button>
          {TRAVEL_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold border shrink-0 transition-colors ${
                activeCategory === cat.id
                  ? 'border-vermilion bg-vermilion text-white'
                  : 'border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {(speechStatus === 'unavailable' || speechError) && (
          <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/70 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {speechError ||
                '目前裝置暫未偵測到日語（ja-JP）語音，仍可正常使用翻卡自測與外來語片假名拆解。'}
            </span>
          </div>
        )}
      </section>

      {/* ==================== MODE A: COMMUTE ONE-HANDED FLASHCARD ==================== */}
      {viewMode === 'flashcard' && currentCard && (
        <section className="max-w-xl mx-auto space-y-3">
          {/* Sub-bar: Progress + Direction Toggle + Continuous Auto-Play */}
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle">
              第 {cardIndex + 1} / {phrases.length} 句・{categoryLabelMap[currentCard.category]}
            </span>

            <button
              type="button"
              onClick={() => {
                setPromptDir((d) => (d === 'zh-to-jp' ? 'jp-to-zh' : 'zh-to-jp'));
                setFlipped(false);
              }}
              className="min-h-[36px] px-2.5 rounded-lg bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder text-xs font-semibold text-indigojp dark:text-indigojp-dark inline-flex items-center gap-1"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{promptDir === 'zh-to-jp' ? '睇中文 → 講日文' : '睇日文 → 估中文'}</span>
            </button>
          </div>

          {/* Interactive Swipeable & Tap-to-Flip Card */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            className="min-h-[300px] sm:min-h-[330px] bg-paper-card dark:bg-sumi-darkCard border-2 border-paper-border dark:border-sumi-darkBorder hover:border-vermilion/40 rounded-3xl p-5 sm:p-7 shadow-stationery flex flex-col justify-between cursor-pointer select-none transition-all active:scale-[0.995]"
          >
            {/* Front prompt */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle">
                  {promptDir === 'zh-to-jp' ? '中文意思（點卡面睇日文）' : '日文原文（點卡面睇中文）'}
                </span>
                {autoPlayLoop && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion inline-flex items-center gap-1">
                    <Repeat className="w-3 h-3" />
                    連續跟讀中
                  </span>
                )}
              </div>

              {promptDir === 'zh-to-jp' ? (
                <h3 className="text-xl sm:text-2xl font-bold leading-snug pt-2">
                  {currentCard.chinese}
                </h3>
              ) : (
                <p className="jp-text text-xl sm:text-2xl font-bold leading-relaxed pt-2">
                  {currentCard.japanese}
                </p>
              )}
            </div>

            {/* Revealed Back Side OR Tap Prompt */}
            {flipped ? (
              <div className="mt-5 pt-4 border-t border-paper-border dark:border-sumi-darkBorder space-y-3">
                {promptDir === 'zh-to-jp' ? (
                  <p className="jp-text text-lg sm:text-xl font-bold leading-relaxed text-vermilion">
                    {currentCard.japanese}
                  </p>
                ) : (
                  <h4 className="text-lg sm:text-xl font-bold leading-snug text-vermilion">
                    {currentCard.chinese}
                  </h4>
                )}

                {/* Pure Kana with Loanword Katakana Highlighted */}
                <p className="jp-text text-sm sm:text-base leading-relaxed text-sumi-muted dark:text-sumi-darkSubtle">
                  {currentCard.kanaSegments.map((seg, idx) =>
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
                  {currentCard.romaji}
                </p>

                {currentCard.katakanaBreakdown.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {currentCard.katakanaBreakdown.map((item) => (
                      <span
                        key={item.word}
                        className="px-2.5 py-1 rounded-xl bg-vermilion-soft/60 dark:bg-vermilion-darkSoft/70 border border-vermilion/20 text-xs"
                      >
                        <strong className="jp-text text-vermilion">{item.word}</strong>
                        <span className="mx-1 opacity-50">＝</span>
                        <span>{item.meaning}</span>
                      </span>
                    ))}
                  </div>
                )}

                {currentCard.note && (
                  <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
                    小貼士：{currentCard.note}
                  </p>
                )}
              </div>
            ) : (
              <div className="my-6 py-6 rounded-2xl bg-paper-muted/60 dark:bg-sumi-darkMuted/50 border border-dashed border-paper-border dark:border-sumi-darkBorder flex flex-col items-center justify-center text-sumi-muted dark:text-sumi-darkSubtle gap-1.5">
                <Eye className="w-5 h-5" />
                <span className="text-xs font-medium">輕點卡片翻面睇答案與片假名拆解</span>
              </div>
            )}

            <div className="pt-2 text-center text-[11px] text-sumi-muted/70 dark:text-sumi-darkSubtle/70">
              左右滑動或點擊下方按鈕切換短句
            </div>
          </div>

          {/* One-Handed Thumb Playback & Navigation Dock */}
          <div className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-3 shadow-stationery space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevCard}
                aria-label="上一句"
                className="min-h-[48px] min-w-[48px] rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted flex items-center justify-center shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => handleSpeak(currentCard.japanese, 1.0)}
                className="min-h-[48px] flex-1 px-3 rounded-xl bg-indigojp hover:bg-indigojp-hover dark:bg-indigojp-dark dark:text-sumi-darkBg text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Volume2 className="w-4 h-4" />
                <span>原速 1.0x</span>
              </button>

              <button
                type="button"
                onClick={() => handleSpeak(currentCard.japanese, 0.7)}
                className="min-h-[48px] flex-1 px-3 rounded-xl border border-indigojp/35 bg-indigojp-soft/75 dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Gauge className="w-4 h-4" />
                <span>慢速 0.7x</span>
              </button>

              <button
                type="button"
                onClick={goNextCard}
                aria-label="下一句"
                className="min-h-[48px] min-w-[48px] rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted flex items-center justify-center shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Continuous Commute Auto-Play Strip */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={speechStatus === 'unavailable'}
                onClick={() => {
                  if (autoPlayLoop) stopAutoLoop();
                  else setAutoPlayLoop(true);
                }}
                className={`min-h-[44px] flex-1 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-45 ${
                  autoPlayLoop
                    ? 'bg-vermilion text-white'
                    : 'bg-paper-muted/80 dark:bg-sumi-darkMuted text-sumi dark:text-sumi-darkText hover:bg-paper-border/60'
                }`}
              >
                {autoPlayLoop ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {autoPlayLoop ? '暫停連續跟讀播放' : '開啟通勤連續跟讀（自動播下一句）'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAutoPlayRate((r) => (r === 1.0 ? 0.7 : 1.0))}
                className="min-h-[44px] px-3 rounded-xl border border-paper-border dark:border-sumi-darkBorder text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle shrink-0"
                title="切換連續跟讀語速"
              >
                {autoPlayRate === 0.7 ? '0.7x' : '1.0x'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==================== MODE B: FULL LIST REFERENCE ==================== */}
      {viewMode === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMaskChinese((v) => !v);
                setRevealedCards({});
              }}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-medium border flex items-center gap-1.5 ${
                maskChinese
                  ? 'border-vermilion bg-vermilion text-white'
                  : 'border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard'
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
              className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-medium border flex items-center gap-1.5 ${
                maskJapanese
                  ? 'border-indigojp bg-indigojp text-white dark:bg-indigojp-dark dark:text-sumi-darkBg'
                  : 'border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard'
              }`}
            >
              {maskJapanese ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>遮罩日文與拼音</span>
            </button>
          </div>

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
                    <div>
                      <span className="text-[11px] font-semibold text-sumi-muted dark:text-sumi-darkSubtle">
                        {categoryLabelMap[phrase.category]}
                      </span>
                      {hideZh ? (
                        <button
                          type="button"
                          onClick={() => toggleRevealCard(phrase.id)}
                          className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-xs font-medium text-sumi-muted flex items-center justify-center gap-1.5 border border-dashed border-paper-border dark:border-sumi-darkBorder"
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

                    {hideJp ? (
                      <button
                        type="button"
                        onClick={() => toggleRevealCard(phrase.id)}
                        className="w-full min-h-[80px] px-4 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-xs font-medium text-sumi-muted flex items-center justify-center gap-1.5 border border-dashed border-paper-border dark:border-sumi-darkBorder"
                      >
                        <Eye className="w-4 h-4" />
                        <span>點擊顯示日文原文、假名與羅馬拼音</span>
                      </button>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-paper/90 dark:bg-sumi-darkBg/70 border border-paper-border/80 dark:border-sumi-darkBorder space-y-2">
                        <p className="jp-text text-lg font-bold leading-relaxed">
                          {phrase.japanese}
                        </p>
                        <p className="jp-text text-sm leading-relaxed text-sumi-muted dark:text-sumi-darkSubtle">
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
                        <p className="text-xs font-mono text-indigojp dark:text-indigojp-dark break-words">
                          {phrase.romaji}
                        </p>
                      </div>
                    )}

                    {phrase.katakanaBreakdown.length > 0 && !hideJp && (
                      <div className="flex flex-wrap gap-1.5">
                        {phrase.katakanaBreakdown.map((item) => (
                          <div
                            key={item.word}
                            className="px-2.5 py-1 rounded-xl bg-vermilion-soft/60 dark:bg-vermilion-darkSoft/70 border border-vermilion/20 text-xs"
                          >
                            <span className="jp-text font-bold text-vermilion">
                              {item.word}
                            </span>
                            <span className="mx-1 opacity-50">＝</span>
                            <span className="text-sumi-muted dark:text-sumi-darkSubtle">
                              {item.reading}
                            </span>
                            <span className="ml-1 font-semibold">（{item.meaning}）</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-paper-border dark:border-sumi-darkBorder flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSpeak(phrase.japanese, 1.0)}
                      className="min-h-[44px] flex-1 px-3 rounded-xl bg-indigojp hover:bg-indigojp-hover dark:bg-indigojp-dark dark:text-sumi-darkBg text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>原速 (1.0x)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSpeak(phrase.japanese, 0.7)}
                      className="min-h-[44px] flex-1 px-3 rounded-xl border border-indigojp/35 bg-indigojp-soft/70 dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Gauge className="w-4 h-4" />
                      <span>慢速 (0.7x)</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
};
