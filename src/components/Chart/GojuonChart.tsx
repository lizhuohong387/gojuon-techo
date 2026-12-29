import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  PenTool,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  CONFUSABLE_GROUPS,
  CONFUSABLE_KEY_SET,
  getConfusableGroupsForKey,
} from '../../data/confusableData';
import {
  DAKUON_ROWS,
  HANDAKUON_ROWS,
  YOUON_COLUMNS,
  YOUON_ROWS,
} from '../../data/extendedKanaData';
import {
  GOJUON_ROWS,
  KANA_LIST,
  VOWEL_COLUMNS,
  getKanaKey,
} from '../../data/kanaData';
import type {
  ChartDisplayMode,
  KanaPair,
  KanaScript,
} from '../../types';
import { SpeechAvailability, speakJapanese } from '../../utils/speech';

interface GojuonChartProps {
  masteredSet: Set<string>;
  kanaProgress: Record<string, number>;
  speechStatus: SpeechAvailability;
  onToggleMastered: (key: string) => void;
  onOpenPractice: (pairId: string, script: KanaScript) => void;
}

function resolveProgress(
  kanaProgress: Record<string, number>,
  masteredSet: Set<string>,
  key: string
): number {
  const raw = kanaProgress?.[key];
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.min(100, Math.round(raw)));
  }
  return masteredSet.has(key) ? 100 : 0;
}

const TileProgressBar: React.FC<{
  progress: number;
  label: string;
}> = ({ progress, label }) => {
  const visualWidth =
    progress <= 0 ? 0 : progress >= 100 ? 100 : Math.max(14, progress);
  const fillClass =
    progress >= 100 ? 'bg-vermilion' : 'bg-amber-400 dark:bg-amber-400';

  return (
    <div
      className="h-1.5 w-full rounded-full bg-paper-border/80 dark:bg-sumi-darkBorder ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06] overflow-hidden"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      {visualWidth > 0 && (
        <div
          className={`h-full min-w-[6px] rounded-full transition-all duration-300 ${fillClass}`}
          style={{ width: `${visualWidth}%` }}
        />
      )}
    </div>
  );
};

export const GojuonChart: React.FC<GojuonChartProps> = ({
  masteredSet,
  kanaProgress,
  speechStatus,
  onToggleMastered,
  onOpenPractice,
}) => {
  const [displayMode, setDisplayMode] = useState<ChartDisplayMode>('hiragana');
  const [highlightConfusable, setHighlightConfusable] = useState(false);
  const [selectedPair, setSelectedPair] = useState<KanaPair>(KANA_LIST[0]);
  const [selectedScript, setSelectedScript] = useState<KanaScript>('hiragana');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showExtended, setShowExtended] = useState(false);
  const [extendedTab, setExtendedTab] = useState<'dakuon' | 'handakuon' | 'youon'>('dakuon');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const gridRows = useMemo(() => {
    return GOJUON_ROWS.map((rowMeta) => {
      const cols: (KanaPair | null)[] = [null, null, null, null, null];
      for (const pair of KANA_LIST) {
        if (pair.row === rowMeta.key) {
          cols[pair.col] = pair;
        }
      }
      return { ...rowMeta, cols };
    });
  }, []);

  const triggerSpeak = (text: string) => {
    const res = speakJapanese(text, 1.0);
    if (!res.ok) {
      setSpeechNotice('目前瀏覽器未偵測到日語語音，可到系統設定安裝日語語音包或繼續使用視覺及手寫功能。');
    } else {
      setSpeechNotice(null);
    }
  };

  const handleSelectCell = (pair: KanaPair) => {
    const script: KanaScript =
      displayMode === 'both' ? selectedScript : displayMode;
    setSelectedPair(pair);
    setSelectedScript(script);
    setMobileSheetOpen(true);
    triggerSpeak(script === 'hiragana' ? pair.hiragana : pair.katakana);
  };

  const targetScript: KanaScript =
    displayMode === 'katakana' ? 'katakana' : 'hiragana';

  const nextLearnTarget = useMemo(() => {
    let firstIncomplete: { pair: KanaPair; progress: number } | null = null;
    let lowest: { pair: KanaPair; progress: number } = {
      pair: KANA_LIST[0],
      progress: resolveProgress(
        kanaProgress,
        masteredSet,
        getKanaKey(targetScript, KANA_LIST[0].id)
      ),
    };

    for (const pair of KANA_LIST) {
      const key = getKanaKey(targetScript, pair.id);
      const prog = resolveProgress(kanaProgress, masteredSet, key);
      if (prog < 100 && !firstIncomplete) {
        firstIncomplete = { pair, progress: prog };
      }
      if (prog < lowest.progress) {
        lowest = { pair, progress: prog };
      }
    }

    if (firstIncomplete) {
      return {
        pair: firstIncomplete.pair,
        progress: firstIncomplete.progress,
        allMastered: false,
      };
    }

    return {
      pair: lowest.pair,
      progress: lowest.progress,
      allMastered: true,
    };
  }, [kanaProgress, masteredSet, targetScript]);

  const nextLearnChar =
    targetScript === 'hiragana'
      ? nextLearnTarget.pair.hiragana
      : nextLearnTarget.pair.katakana;

  const activeScript: KanaScript =
    displayMode === 'both' ? selectedScript : displayMode;
  const activeChar =
    activeScript === 'hiragana' ? selectedPair.hiragana : selectedPair.katakana;
  const activeKey = getKanaKey(activeScript, selectedPair.id);
  const activeProgress = resolveProgress(kanaProgress, masteredSet, activeKey);
  const selectedHiraProgress = resolveProgress(
    kanaProgress,
    masteredSet,
    getKanaKey('hiragana', selectedPair.id)
  );
  const selectedKataProgress = resolveProgress(
    kanaProgress,
    masteredSet,
    getKanaKey('katakana', selectedPair.id)
  );
  const isActiveMastered = activeProgress >= 100 || masteredSet.has(activeKey);
  const activeConfusableGroups = getConfusableGroupsForKey(activeKey);

  return (
    <div className={`space-y-4 sm:space-y-5 ${mobileSheetOpen ? 'pb-56 lg:pb-0' : ''}`}>
      {/* Page Header & Controls */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-wide">
              五十音總表
            </h2>
            <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
              點擊任何假名即時發聲並彈出口訣卡片（橫向為「行」、直向為「列」）。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setHighlightConfusable((v) => !v)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium border flex items-center justify-center gap-2 transition-all shrink-0 ${
              highlightConfusable
                ? 'bg-vermilion text-white border-vermilion shadow-sm'
                : 'bg-paper-muted/70 dark:bg-sumi-darkMuted border-paper-border dark:border-sumi-darkBorder text-sumi dark:text-sumi-darkText hover:border-vermilion/50'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>易混淆高亮</span>
          </button>
        </div>

        {/* Display mode segmented control */}
        <div className="mt-3.5 grid grid-cols-3 sm:inline-flex gap-1.5 sm:gap-2">
          {(
            [
              { id: 'hiragana', label: '平假名 (あ)' },
              { id: 'katakana', label: '片假名 (ア)' },
              { id: 'both', label: '平＋片雙顯' },
            ] as { id: ChartDisplayMode; label: string }[]
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => {
                setDisplayMode(mode.id);
                if (mode.id === 'hiragana' || mode.id === 'katakana') {
                  setSelectedScript(mode.id);
                }
              }}
              className={`min-h-[44px] px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                displayMode === mode.id
                  ? 'bg-indigojp text-white dark:bg-indigojp-dark dark:text-sumi-darkBg shadow-sm'
                  : 'bg-paper-muted/70 dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle hover:text-sumi dark:hover:text-sumi-darkText'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Prominent top 「馬上來學」 tactile CTA */}
        <button
          type="button"
          onClick={() => onOpenPractice(nextLearnTarget.pair.id, targetScript)}
          className="mt-3.5 w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-vermilion hover:bg-vermilion-hover border border-vermilion-hover border-b-[3px] border-b-[#8F2F1C] dark:border-b-[#7A2515] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm active:translate-y-[1px] transition-all"
        >
          <PenTool className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {nextLearnTarget.allMastered ? (
              <>
                重溫練習「<span className="jp-text">{nextLearnChar}</span>」({nextLearnTarget.pair.romaji})
              </>
            ) : (
              <>
                馬上來學・繼續練習「<span className="jp-text">{nextLearnChar}</span>」({nextLearnTarget.pair.romaji})
              </>
            )}
          </span>
          {!nextLearnTarget.allMastered && nextLearnTarget.progress > 0 && (
            <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-white/20 font-semibold">
              {nextLearnTarget.progress}%
            </span>
          )}
          <ArrowRight className="w-4 h-4 shrink-0 opacity-90" />
        </button>

        {(speechNotice || speechStatus === 'unavailable') && (
          <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {speechNotice ||
                '系統暫未偵測到日語語音（ja-JP），發音功能可能無法播放。iOS／Android／Windows 可於系統語音設定下載日語語音。'}
            </span>
          </div>
        )}
      </section>

      {/* Main Content Grid: Chart + Desktop Sticky Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-3 sm:p-5 shadow-stationery">
          {/* Compact Proficiency Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[11px] text-sumi-muted dark:text-sumi-darkSubtle">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-1.5 rounded-full bg-paper-border/80 dark:bg-sumi-darkBorder inline-block" />
                未開始
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                練習中
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-1.5 rounded-full bg-vermilion inline-block" />
                已掌握
              </span>
            </div>
            {displayMode === 'both' && (
              <span className="text-[11px] font-medium text-indigojp dark:text-indigojp-dark">
                底條：左平假名・右片假名
              </span>
            )}
          </div>

          {/* Column headers (直向為列) */}
          <div className="grid grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] sm:grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2 mb-2 text-center">
            <div className="text-[11px] font-medium text-sumi-muted dark:text-sumi-darkSubtle flex items-center justify-center">
              行＼列
            </div>
            {VOWEL_COLUMNS.map((vc) => (
              <div
                key={vc.col}
                className="py-1.5 rounded-lg bg-paper-muted/70 dark:bg-sumi-darkMuted/70 text-xs font-semibold text-indigojp dark:text-indigojp-dark"
              >
                <span className="jp-text">{vc.label}</span>
                <span className="hidden sm:inline text-[11px] font-normal ml-1 opacity-75">
                  ({vc.romaji})
                </span>
              </div>
            ))}
          </div>

          {/* Rows (橫向為行) */}
          <div className="space-y-1.5 sm:space-y-2">
            {gridRows.map((row) => (
              <div
                key={row.key}
                className="grid grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] sm:grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2 items-stretch"
              >
                <div className="flex items-center justify-center rounded-xl bg-paper-muted/50 dark:bg-sumi-darkMuted/50 text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle">
                  <span className="jp-text">{row.label}</span>
                </div>

                {row.cols.map((pair, colIdx) => {
                  if (!pair) {
                    return (
                      <div
                        key={`${row.key}-empty-${colIdx}`}
                        aria-hidden="true"
                        className="min-h-[68px] sm:min-h-[78px] rounded-2xl bg-paper-muted/25 dark:bg-sumi-darkMuted/20 border border-dashed border-paper-border/50 dark:border-sumi-darkBorder/40"
                      />
                    );
                  }

                  const hiraKey = getKanaKey('hiragana', pair.id);
                  const kataKey = getKanaKey('katakana', pair.id);
                  const hiraProgress = resolveProgress(
                    kanaProgress,
                    masteredSet,
                    hiraKey
                  );
                  const kataProgress = resolveProgress(
                    kanaProgress,
                    masteredSet,
                    kataKey
                  );
                  const singleProgress =
                    displayMode === 'katakana' ? kataProgress : hiraProgress;

                  const isMastered =
                    displayMode === 'hiragana'
                      ? hiraProgress >= 100
                      : displayMode === 'katakana'
                      ? kataProgress >= 100
                      : hiraProgress >= 100 && kataProgress >= 100;

                  const isConfusable =
                    displayMode === 'hiragana'
                      ? CONFUSABLE_KEY_SET.has(hiraKey)
                      : displayMode === 'katakana'
                      ? CONFUSABLE_KEY_SET.has(kataKey)
                      : CONFUSABLE_KEY_SET.has(hiraKey) ||
                        CONFUSABLE_KEY_SET.has(kataKey);

                  const isSelected = selectedPair.id === pair.id;

                  return (
                    <button
                      key={pair.id}
                      type="button"
                      onClick={() => handleSelectCell(pair)}
                      className={`group relative min-h-[68px] sm:min-h-[78px] px-1.5 sm:px-2.5 pt-2 pb-1.5 sm:pt-2.5 sm:pb-2 rounded-2xl border border-b-[3px] text-center flex flex-col items-center justify-between transition-all active:translate-y-[1px] ${
                        isSelected
                          ? 'border-vermilion border-b-vermilion-hover bg-vermilion-soft/75 dark:bg-vermilion-darkSoft ring-2 ring-vermilion/20'
                          : highlightConfusable && isConfusable
                          ? 'border-amber-500 border-b-amber-600 dark:border-b-amber-700 bg-amber-50/90 dark:bg-amber-950/35 ring-1 ring-amber-400/50'
                          : highlightConfusable
                          ? 'border-paper-border/60 border-b-paper-border/80 dark:border-sumi-darkBorder/60 dark:border-b-sumi-darkBorder/80 bg-paper/50 dark:bg-sumi-darkBg/40 opacity-50'
                          : isMastered
                          ? 'border-vermilion/30 border-b-vermilion/55 dark:border-vermilion/40 dark:border-b-vermilion/65 bg-vermilion-soft/20 dark:bg-vermilion-darkSoft/30 hover:border-vermilion/60'
                          : 'border-paper-border border-b-[#CFC6B8] dark:border-sumi-darkBorder dark:border-b-[#0D0F0E] bg-paper/80 dark:bg-sumi-darkBg/70 hover:border-indigojp/50 hover:border-b-indigojp/65 hover:bg-paper-card dark:hover:bg-sumi-darkMuted/80'
                      }`}
                    >
                      {isMastered && (
                        <span
                          title="已完全掌握"
                          className="absolute top-1 right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-vermilion/15 text-vermilion flex items-center justify-center"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                      {highlightConfusable && isConfusable && (
                        <span className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-amber-500" />
                      )}

                      <div className="flex flex-col items-center justify-center flex-1 w-full min-w-0">
                        {displayMode === 'both' ? (
                          <div className="flex items-baseline justify-center gap-0.5 sm:gap-1 leading-none">
                            <span className="jp-text text-[17px] sm:text-xl font-bold">
                              {pair.hiragana}
                            </span>
                            <span className="jp-text text-xs sm:text-base text-indigojp dark:text-indigojp-dark font-semibold">
                              {pair.katakana}
                            </span>
                          </div>
                        ) : (
                          <span className="jp-text text-[22px] sm:text-[26px] font-bold leading-none">
                            {displayMode === 'hiragana'
                              ? pair.hiragana
                              : pair.katakana}
                          </span>
                        )}

                        <span className="text-[10px] sm:text-xs font-medium text-sumi-muted dark:text-sumi-darkSubtle mt-1 leading-none truncate max-w-full">
                          {pair.romaji}
                        </span>
                      </div>

                      {displayMode === 'both' ? (
                        <div className="w-full mt-1.5 grid grid-cols-2 gap-1">
                          <TileProgressBar
                            progress={hiraProgress}
                            label={`${pair.hiragana} 平假名熟練度 ${hiraProgress}%`}
                          />
                          <TileProgressBar
                            progress={kataProgress}
                            label={`${pair.katakana} 片假名熟練度 ${kataProgress}%`}
                          />
                        </div>
                      ) : (
                        <div className="w-full mt-1.5">
                          <TileProgressBar
                            progress={singleProgress}
                            label={`${
                              displayMode === 'hiragana'
                                ? pair.hiragana
                                : pair.katakana
                            } 熟練度 ${singleProgress}%`}
                          />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        {/* Desktop-only Sticky Inspector Panel (Mobile uses floating Bottom Sheet below!) */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          <div className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-5 shadow-stationery">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-paper-muted dark:bg-sumi-darkMuted border border-paper-border dark:border-sumi-darkBorder flex items-center justify-center">
                  <span className="jp-text text-4xl font-bold text-vermilion">
                    {activeChar}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-bold">{selectedPair.romaji}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle">
                      {selectedPair.rowLabel}
                    </span>
                  </div>
                  <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-1">
                    平假名 <strong className="jp-text text-sm text-sumi dark:text-sumi-darkText">{selectedPair.hiragana}</strong>
                    {' ・ '}
                    片假名 <strong className="jp-text text-sm text-sumi dark:text-sumi-darkText">{selectedPair.katakana}</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerSpeak(activeChar)}
                aria-label="播放發音"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-indigojp-soft dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark flex items-center justify-center hover:opacity-90 active:scale-95 transition-all"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {displayMode === 'both' && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(['hiragana', 'katakana'] as KanaScript[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setSelectedScript(sc)}
                    className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold border transition-colors ${
                      activeScript === sc
                        ? 'border-vermilion bg-vermilion-soft text-vermilion dark:bg-vermilion-darkSoft'
                        : 'border-paper-border dark:border-sumi-darkBorder text-sumi-muted dark:text-sumi-darkSubtle'
                    }`}
                  >
                    {sc === 'hiragana'
                      ? `平假名 ${selectedPair.hiragana} · ${selectedHiraProgress}%`
                      : `片假名 ${selectedPair.katakana} · ${selectedKataProgress}%`}
                  </button>
                ))}
              </div>
            )}

            {/* Exact Proficiency Bar (Desktop Inspector) */}
            <div className="mt-3.5 p-3 rounded-xl bg-paper-muted/60 dark:bg-sumi-darkMuted/60 border border-paper-border/70 dark:border-sumi-darkBorder">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span
                  className={`font-semibold ${
                    activeProgress >= 100
                      ? 'text-vermilion'
                      : 'text-sumi dark:text-sumi-darkText'
                  }`}
                >
                  {activeProgress >= 100
                    ? '已完全掌握 100%'
                    : `熟練度 ${activeProgress}%`}
                </span>
                <span className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle">
                  {activeScript === 'hiragana' ? '平假名' : '片假名'}
                </span>
              </div>
              <div
                className="h-2 w-full rounded-full bg-paper-border/80 dark:bg-sumi-darkBorder overflow-hidden"
                role="progressbar"
                aria-valuenow={activeProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${activeChar} 熟練度 ${activeProgress}%`}
              >
                {activeProgress > 0 && (
                  <div
                    className={`h-full min-w-[6px] rounded-full transition-all duration-300 ${
                      activeProgress >= 100
                        ? 'bg-vermilion'
                        : 'bg-amber-400 dark:bg-amber-400'
                    }`}
                    style={{ width: `${activeProgress}%` }}
                  />
                )}
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-paper-muted/70 dark:bg-sumi-darkMuted/70 text-sm leading-relaxed">
              <div className="text-[11px] font-semibold text-indigojp dark:text-indigojp-dark mb-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                記憶口訣
              </div>
              <p>
                {activeScript === 'hiragana'
                  ? selectedPair.hiraganaMnemonic
                  : selectedPair.katakanaMnemonic}
              </p>
            </div>

            <div className="mt-3 p-3 rounded-xl border border-paper-border dark:border-sumi-darkBorder flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle">
                  旅遊高頻單字
                </div>
                <div className="jp-text text-base font-bold mt-0.5 truncate">
                  {selectedPair.travelWord.word}
                </div>
                <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
                  {selectedPair.travelWord.romaji} — {selectedPair.travelWord.meaning}
                </div>
              </div>
              <button
                type="button"
                onClick={() => triggerSpeak(selectedPair.travelWord.word)}
                aria-label="播放單字發音"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-paper-muted dark:bg-sumi-darkMuted flex items-center justify-center shrink-0 hover:text-vermilion transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => onOpenPractice(selectedPair.id, activeScript)}
                className="min-h-[46px] w-full px-4 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <PenTool className="w-4 h-4" />
                <span>練習「{activeChar}」筆順手寫</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleMastered(activeKey)}
                className={`min-h-[44px] w-full px-4 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                  isActiveMastered
                    ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{isActiveMastered ? '已標記為掌握' : '標記此字已掌握'}</span>
              </button>
            </div>

            {activeConfusableGroups.length > 0 && (
              <div className="mt-3 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/50 text-xs">
                <div className="font-semibold text-amber-900 dark:text-amber-300 mb-1">
                  易混淆組合：{activeConfusableGroups[0].title}
                </div>
                <p className="text-amber-800 dark:text-amber-200/90 leading-relaxed">
                  {activeConfusableGroups[0].summary}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Confusable Side-by-Side Comparison Section */}
      {highlightConfusable && (
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-amber-400/60 dark:border-amber-700/60 rounded-2xl p-4 sm:p-5 shadow-stationery">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                <Eye className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                易混淆假名並列對比與辨識口訣
              </h3>
              <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                點擊任一假名即時試聽，或一鍵跳轉練習真實筆順起筆方向。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {CONFUSABLE_GROUPS.map((group) => (
              <div
                key={group.id}
                className="rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 p-3.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="jp-text text-lg font-bold text-vermilion">
                      {group.title}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle">
                      {group.script === 'katakana' ? '片假名' : '平假名'}
                    </span>
                  </div>
                  <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle leading-relaxed mb-3">
                    {group.summary}
                  </p>

                  <div className="space-y-2">
                    {group.members.map((member) => (
                      <div
                        key={`${member.script}-${member.pairId}`}
                        className="p-2.5 rounded-xl bg-paper-card dark:bg-sumi-darkCard border border-paper-border/80 dark:border-sumi-darkBorder flex items-start gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => triggerSpeak(member.char)}
                          className="w-12 h-12 rounded-xl bg-vermilion-soft/70 dark:bg-vermilion-darkSoft text-vermilion flex flex-col items-center justify-center shrink-0 active:scale-95 transition-transform"
                          title={`播放 ${member.char} 發音`}
                        >
                          <span className="jp-text text-2xl font-bold leading-none">
                            {member.char}
                          </span>
                          <span className="text-[10px] font-medium mt-0.5">
                            {member.romaji}
                          </span>
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-semibold text-indigojp dark:text-indigojp-dark">
                            {member.strokeDirection}
                          </div>
                          <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5 leading-snug">
                            {member.tip}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenPractice(member.pairId, member.script)
                            }
                            className="mt-1.5 text-[11px] font-semibold text-vermilion hover:underline inline-flex items-center gap-1"
                          >
                            <PenTool className="w-3 h-3" />
                            練習筆順
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Collapsible Extended Reference: Dakuon / Handakuon / Youon */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl shadow-stationery overflow-hidden">
        <button
          type="button"
          onClick={() => setShowExtended((v) => !v)}
          className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between text-left hover:bg-paper-muted/40 dark:hover:bg-sumi-darkMuted/40 transition-colors"
        >
          <div>
            <h3 className="text-base font-bold">
              濁音・半濁音・拗音速查表
            </h3>
            <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
              包含 が／ざ／だ／ば行、ぱ行及 きゃ～ぴゃ 拗音，點擊即時發音
            </p>
          </div>
          {showExtended ? (
            <ChevronUp className="w-5 h-5 text-sumi-muted shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-sumi-muted shrink-0" />
          )}
        </button>

        {showExtended && (
          <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-paper-border dark:border-sumi-darkBorder space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'dakuon', label: '濁音（20）' },
                  { id: 'handakuon', label: '半濁音（5）' },
                  { id: 'youon', label: '拗音（33）' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExtendedTab(tab.id)}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-medium transition-colors ${
                    extendedTab === tab.id
                      ? 'bg-indigojp text-white dark:bg-indigojp-dark dark:text-sumi-darkBg'
                      : 'bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {extendedTab !== 'youon' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-[3rem_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2 text-center">
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle flex items-center justify-center">
                    行＼列
                  </div>
                  {VOWEL_COLUMNS.map((vc) => (
                    <div
                      key={vc.col}
                      className="py-1 rounded-lg bg-paper-muted/70 dark:bg-sumi-darkMuted text-xs font-semibold text-indigojp dark:text-indigojp-dark"
                    >
                      <span className="jp-text">{vc.label}</span>
                    </div>
                  ))}
                </div>
                {(extendedTab === 'dakuon' ? DAKUON_ROWS : HANDAKUON_ROWS).map(
                  (row) => (
                    <div
                      key={row.rowLabel}
                      className="grid grid-cols-[3rem_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2"
                    >
                      <div className="flex items-center justify-center rounded-lg bg-paper-muted/50 dark:bg-sumi-darkMuted/50 text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle">
                        <span className="jp-text">{row.rowLabel}</span>
                      </div>
                      {row.entries.map((entry, idx) =>
                        entry ? (
                          <button
                            key={entry.hiragana}
                            type="button"
                            onClick={() => triggerSpeak(entry.hiragana)}
                            className="min-h-[56px] p-1.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-vermilion/60 flex flex-col items-center justify-center active:scale-95 transition-all"
                          >
                            <div className="flex items-baseline gap-1 leading-none">
                              {displayMode !== 'katakana' && (
                                <span className="jp-text text-xl font-bold">
                                  {entry.hiragana}
                                </span>
                              )}
                              {displayMode !== 'hiragana' && (
                                <span
                                  className={`jp-text font-bold ${
                                    displayMode === 'both'
                                      ? 'text-sm text-indigojp dark:text-indigojp-dark'
                                      : 'text-xl'
                                  }`}
                                >
                                  {entry.katakana}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle mt-1">
                              {entry.romaji}
                            </span>
                          </button>
                        ) : (
                          <div key={idx} />
                        )
                      )}
                    </div>
                  )
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-[3.5rem_repeat(3,minmax(0,1fr))] gap-2 text-center">
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle flex items-center justify-center">
                    行＼列
                  </div>
                  {YOUON_COLUMNS.map((yc) => (
                    <div
                      key={yc.col}
                      className="py-1 rounded-lg bg-paper-muted/70 dark:bg-sumi-darkMuted text-xs font-semibold text-indigojp dark:text-indigojp-dark"
                    >
                      <span className="jp-text">{yc.label}</span> ({yc.romaji})
                    </div>
                  ))}
                </div>
                {YOUON_ROWS.map((row) => (
                  <div
                    key={row.rowLabel}
                    className="grid grid-cols-[3.5rem_repeat(3,minmax(0,1fr))] gap-2"
                  >
                    <div className="flex items-center justify-center rounded-lg bg-paper-muted/50 dark:bg-sumi-darkMuted/50 text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle">
                      <span className="jp-text">{row.rowLabel}</span>
                    </div>
                    {row.entries.map((entry, idx) =>
                      entry ? (
                        <button
                          key={entry.hiragana}
                          type="button"
                          onClick={() => triggerSpeak(entry.hiragana)}
                          className="min-h-[56px] p-2 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 hover:border-vermilion/60 flex flex-col items-center justify-center active:scale-95 transition-all"
                        >
                          <div className="flex items-baseline gap-1.5 leading-none">
                            {displayMode !== 'katakana' && (
                              <span className="jp-text text-lg sm:text-xl font-bold">
                                {entry.hiragana}
                              </span>
                            )}
                            {displayMode !== 'hiragana' && (
                              <span
                                className={`jp-text font-bold ${
                                  displayMode === 'both'
                                    ? 'text-sm text-indigojp dark:text-indigojp-dark'
                                    : 'text-lg sm:text-xl'
                                }`}
                              >
                                {entry.katakana}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle mt-1">
                            {entry.romaji}
                          </span>
                        </button>
                      ) : (
                        <div key={idx} />
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Mobile Sticky Floating Bottom Sheet Inspector (sits right above Bottom Tab Bar!) */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-label="假名快查卡片"
          className="lg:hidden fixed inset-x-2.5 z-30 bottom-[calc(64px+env(safe-area-inset-bottom,0px))] max-w-lg mx-auto rounded-2xl border border-vermilion/35 bg-paper-card/98 dark:bg-sumi-darkCard/98 backdrop-blur-md shadow-[0_-6px_28px_rgba(31,36,33,0.16)] p-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => triggerSpeak(activeChar)}
                className="w-12 h-12 rounded-xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                aria-label="重播發音"
              >
                <span className="jp-text text-3xl font-bold leading-none">
                  {activeChar}
                </span>
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-lg font-bold leading-none">
                    {selectedPair.romaji}
                  </span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted dark:text-sumi-darkSubtle">
                    平 {selectedPair.hiragana} / 片 {selectedPair.katakana}
                  </span>
                </div>
                <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-1 line-clamp-2 leading-snug">
                  {activeScript === 'hiragana'
                    ? selectedPair.hiraganaMnemonic
                    : selectedPair.katakanaMnemonic}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => triggerSpeak(activeChar)}
                aria-label="播放發音"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-indigojp-soft dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark flex items-center justify-center"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="收起卡片"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-sumi-muted flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {displayMode === 'both' && (
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {(['hiragana', 'katakana'] as KanaScript[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setSelectedScript(sc)}
                  className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold border ${
                    activeScript === sc
                      ? 'border-vermilion bg-vermilion-soft text-vermilion dark:bg-vermilion-darkSoft'
                      : 'border-paper-border dark:border-sumi-darkBorder text-sumi-muted'
                  }`}
                >
                  {sc === 'hiragana'
                    ? `平假名 ${selectedPair.hiragana} · ${selectedHiraProgress}%`
                    : `片假名 ${selectedPair.katakana} · ${selectedKataProgress}%`}
                </button>
              ))}
            </div>
          )}

          {/* Exact Proficiency Bar (Mobile Bottom Sheet) */}
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span
                className={`font-semibold ${
                  activeProgress >= 100
                    ? 'text-vermilion'
                    : 'text-sumi dark:text-sumi-darkText'
                }`}
              >
                {activeProgress >= 100
                  ? '已完全掌握 100%'
                  : `熟練度 ${activeProgress}%`}
              </span>
              <span className="text-sumi-muted dark:text-sumi-darkSubtle">
                {activeScript === 'hiragana' ? '平假名' : '片假名'}
              </span>
            </div>
            <div
              className="h-1.5 w-full rounded-full bg-paper-border/80 dark:bg-sumi-darkBorder overflow-hidden"
              role="progressbar"
              aria-valuenow={activeProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${activeChar} 熟練度 ${activeProgress}%`}
            >
              {activeProgress > 0 && (
                <div
                  className={`h-full min-w-[6px] rounded-full transition-all duration-300 ${
                    activeProgress >= 100
                      ? 'bg-vermilion'
                      : 'bg-amber-400 dark:bg-amber-400'
                  }`}
                  style={{ width: `${activeProgress}%` }}
                />
              )}
            </div>
          </div>

          {/* Compact travel word + action buttons */}
          <div className="mt-2.5 pt-2.5 border-t border-paper-border dark:border-sumi-darkBorder flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => triggerSpeak(selectedPair.travelWord.word)}
              className="text-left min-w-0 flex-1 text-xs truncate"
            >
              <span className="jp-text font-bold text-sumi dark:text-sumi-darkText">
                {selectedPair.travelWord.word}
              </span>{' '}
              <span className="text-sumi-muted dark:text-sumi-darkSubtle">
                ({selectedPair.travelWord.meaning})
              </span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleMastered(activeKey)}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                  isActiveMastered
                    ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-paper-border dark:border-sumi-darkBorder'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isActiveMastered ? '已掌握' : '掌握'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenPractice(selectedPair.id, activeScript)}
                className="min-h-[42px] px-3.5 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>去練寫</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
