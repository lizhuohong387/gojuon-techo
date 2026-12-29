import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Flame,
  Grid2X2,
  PenTool,
  Plane,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  KANA_BY_ID,
  KANA_LIST,
  getCharFromPair,
  getKanaKey,
} from '../../data/kanaData';
import { TRAVEL_PHRASES } from '../../data/travelPhrases';
import type {
  KanaScript,
  QuizQuickLaunchId,
  StoredAppData,
} from '../../types';
import { speakJapanese } from '../../utils/speech';
import {
  downloadProgressJson,
  exportDataAsJsonString,
} from '../../utils/storage';

interface TodayViewProps {
  data: StoredAppData;
  masteredSet: Set<string>;
  kanaProgress: Record<string, number>;
  masteredCounts: { hiragana: number; katakana: number; total: number };
  onOpenPractice: (pairId: string, script: KanaScript) => void;
  onQuickLaunchQuiz: (presetId: QuizQuickLaunchId) => void;
  onOpenTravel: () => void;
  onRemoveMistake: (key: string) => void;
  onImportJson: (raw: string) => void;
  onResetAll: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  data,
  masteredSet,
  kanaProgress,
  masteredCounts,
  onOpenPractice,
  onQuickLaunchQuiz,
  onOpenTravel,
  onRemoveMistake,
  onImportJson,
  onResetAll,
}) => {
  const [phraseOffset, setPhraseOffset] = useState(0);
  const [showBackupPanel, setShowBackupPanel] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Recommend next kana with progress < 100 (Hiragana first, then Katakana)
  const nextRecommended = useMemo(() => {
    const readProgress = (key: string) =>
      Math.max(
        0,
        Math.min(100, kanaProgress[key] ?? (masteredSet.has(key) ? 100 : 0))
      );

    for (const pair of KANA_LIST) {
      const k = getKanaKey('hiragana', pair.id);
      const progress = readProgress(k);
      if (progress < 100) {
        return { pair, script: 'hiragana' as KanaScript, progress };
      }
    }
    for (const pair of KANA_LIST) {
      const k = getKanaKey('katakana', pair.id);
      const progress = readProgress(k);
      if (progress < 100) {
        return { pair, script: 'katakana' as KanaScript, progress };
      }
    }
    const fallbackKey = getKanaKey('hiragana', KANA_LIST[0].id);
    return {
      pair: KANA_LIST[0],
      script: 'hiragana' as KanaScript,
      progress: readProgress(fallbackKey),
    };
  }, [kanaProgress, masteredSet]);

  const dailyPhrase = useMemo(() => {
    const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    const idx = (daySeed + phraseOffset) % TRAVEL_PHRASES.length;
    return TRAVEL_PHRASES[idx];
  }, [phraseOffset]);

  const mistakeList = useMemo(
    () => Object.values(data.mistakes).sort((a, b) => b.count - a.count),
    [data.mistakes]
  );

  const hiraPct = Math.round((masteredCounts.hiragana / 46) * 100);
  const kataPct = Math.round((masteredCounts.katakana / 46) * 100);
  const accuracyPct =
    data.quizStats.totalAnswered > 0
      ? Math.round(
          (data.quizStats.totalCorrect / data.quizStats.totalAnswered) * 100
        )
      : 0;

  const recChar = getCharFromPair(nextRecommended.pair, nextRecommended.script);
  const recProgress = nextRecommended.progress;

  const handleCopyJson = async () => {
    const json = exportDataAsJsonString(data);
    try {
      await navigator.clipboard.writeText(json);
      setCopyFeedback('已複製 JSON 備份內容到剪貼簿！');
      window.setTimeout(() => setCopyFeedback(null), 3000);
    } catch {
      setCopyFeedback('瀏覽器限制自動複製，請改用「下載 JSON 檔案」。');
    }
  };

  const handleImportText = () => {
    if (!pasteText.trim()) return;
    try {
      onImportJson(pasteText.trim());
      setImportStatus({ type: 'success', message: '成功匯入學習進度與設定！' });
      setPasteText('');
    } catch (err) {
      setImportStatus({
        type: 'error',
        message:
          err instanceof Error
            ? `匯入失敗：${err.message}`
            : 'JSON 格式無效，請檢查後重試。',
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportJson(String(reader.result || ''));
        setImportStatus({
          type: 'success',
          message: `已成功由「${file.name}」還原學習進度！`,
        });
      } catch (err) {
        setImportStatus({
          type: 'error',
          message:
            err instanceof Error ? `檔案匯入失敗：${err.message}` : '檔案格式不正確。',
        });
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Daily Stationery Cover Header */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-6 shadow-stationery">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-vermilion tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              今日手帖・通勤 5 分鐘練習
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">
              {masteredCounts.total === 0
                ? '開始寫低第一個假名！'
                : masteredCounts.total >= 92
                ? '92 個五十音已全數掌握！'
                : `已掌握 ${masteredCounts.total} / 92 個假名，繼續保持！`}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion text-xs font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4" />
              <span>連續 {data.daily.streakDays} 日</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle">
              今日 {data.daily.todayActions} 次練習
            </div>
          </div>
        </div>

        {/* 3 Actionable One-Tap Daily Cards */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Action 1: Continue Next Unmastered Kana */}
          <button
            type="button"
            onClick={() =>
              onOpenPractice(nextRecommended.pair.id, nextRecommended.script)
            }
            className="group p-4 rounded-2xl border-2 border-vermilion/35 bg-vermilion-soft/45 dark:bg-vermilion-darkSoft/60 hover:border-vermilion text-left flex items-center gap-3.5 transition-all active:scale-[0.98]"
          >
            <div className="w-14 h-14 rounded-2xl bg-vermilion text-white flex items-center justify-center shrink-0 shadow-sm">
              <span className="jp-text text-3xl font-bold leading-none">{recChar}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-vermilion">
                下一步・智慧引導練寫
              </div>
              <div className="text-base font-bold mt-0.5 flex items-center gap-1.5">
                <span>
                  練寫「{recChar}」({nextRecommended.pair.romaji})
                </span>
                <ArrowRight className="w-4 h-4 text-vermilion group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5 truncate">
                {nextRecommended.script === 'hiragana' ? '平假名' : '片假名'}・
                {nextRecommended.pair.rowLabel}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-paper-border/90 dark:bg-sumi-darkBg/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      recProgress >= 100 ? 'bg-vermilion' : 'bg-amber-400'
                    }`}
                    style={{
                      width:
                        recProgress > 0 ? `${Math.max(8, recProgress)}%` : '0%',
                    }}
                  />
                </div>
                <span
                  className={`text-[11px] font-bold shrink-0 tabular-nums ${
                    recProgress >= 100
                      ? 'text-vermilion'
                      : recProgress > 0
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-sumi-muted dark:text-sumi-darkSubtle'
                  }`}
                >
                  熟練度 {recProgress}%
                </span>
              </div>
            </div>
          </button>

          {/* Action 2: One-Tap Warmup or Mistake Rescue Quiz */}
          <button
            type="button"
            onClick={() =>
              onQuickLaunchQuiz(
                mistakeList.length > 0 ? 'mistakes-rescue' : 'daily-warmup'
              )
            }
            className="group p-4 rounded-2xl border border-paper-border dark:border-sumi-darkBorder bg-paper/80 dark:bg-sumi-darkBg/60 hover:border-indigojp/60 text-left flex items-center gap-3.5 transition-all active:scale-[0.98]"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigojp text-white dark:bg-indigojp-dark dark:text-sumi-darkBg flex items-center justify-center shrink-0 shadow-sm">
              <Zap className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-indigojp dark:text-indigojp-dark">
                {mistakeList.length > 0 ? `錯題急救（${mistakeList.length} 字）` : '一鍵快測'}
              </div>
              <div className="text-base font-bold mt-0.5 flex items-center gap-1.5">
                <span>
                  {mistakeList.length > 0 ? '立即重溫錯題' : '今日 5 分鐘熱身'}
                </span>
                <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                答啱自動過下一題，零等待刷題
              </div>
            </div>
          </button>

          {/* Action 3: Duolingo-style Matching Mini-Game */}
          <button
            type="button"
            onClick={() => onQuickLaunchQuiz('matching-game')}
            className="group p-4 rounded-2xl border border-paper-border dark:border-sumi-darkBorder bg-paper/80 dark:bg-sumi-darkBg/60 hover:border-emerald-600/50 text-left flex items-center gap-3.5 transition-all active:scale-[0.98]"
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Grid2X2 className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                輕鬆互動・通勤最啱
              </div>
              <div className="text-base font-bold mt-0.5 flex items-center gap-1.5">
                <span>假名配對消消樂</span>
                <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                2 回合連連看，單手 1 分鐘完賽
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Daily 1-Phrase Travel Spotlight Card */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="text-xs font-bold text-indigojp dark:text-indigojp-dark flex items-center gap-1.5">
            <Plane className="w-4 h-4" />
            今日 1 句日本旅遊短句
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPhraseOffset((o) => o + 1)}
              aria-label="換一句"
              className="min-h-[36px] px-2.5 rounded-lg bg-paper-muted dark:bg-sumi-darkMuted text-xs font-medium text-sumi-muted inline-flex items-center gap-1 hover:text-sumi"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>換一句</span>
            </button>
            <button
              type="button"
              onClick={onOpenTravel}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-vermilion hover:underline"
            >
              全部閃卡 →
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-base font-bold">{dailyPhrase.chinese}</div>
            <div className="jp-text text-lg font-bold text-vermilion mt-1">
              {dailyPhrase.japanese}
            </div>
            <div className="text-xs font-mono text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
              {dailyPhrase.romaji}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => speakJapanese(dailyPhrase.japanese, 1.0)}
              className="min-h-[44px] px-4 rounded-xl bg-indigojp hover:bg-indigojp-hover dark:bg-indigojp-dark dark:text-sumi-darkBg text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              <span>原速聽</span>
            </button>
            <button
              type="button"
              onClick={() => speakJapanese(dailyPhrase.japanese, 0.7)}
              className="min-h-[44px] px-3.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder text-xs font-semibold"
            >
              慢速 0.7x
            </button>
          </div>
        </div>
      </section>

      {/* Mastery Bars & Quiz Stats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder shadow-stationery">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>平假名掌握度</span>
            <span className="text-vermilion">{masteredCounts.hiragana} / 46</span>
          </div>
          <div className="mt-2.5 h-2 rounded-full bg-paper-muted dark:bg-sumi-darkMuted overflow-hidden">
            <div
              className="h-full bg-vermilion rounded-full transition-all duration-300"
              style={{ width: `${hiraPct}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs text-sumi-muted dark:text-sumi-darkSubtle">
            已完成 {hiraPct}%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder shadow-stationery">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>片假名掌握度</span>
            <span className="text-indigojp dark:text-indigojp-dark">
              {masteredCounts.katakana} / 46
            </span>
          </div>
          <div className="mt-2.5 h-2 rounded-full bg-paper-muted dark:bg-sumi-darkMuted overflow-hidden">
            <div
              className="h-full bg-indigojp dark:bg-indigojp-dark rounded-full transition-all duration-300"
              style={{ width: `${kataPct}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs text-sumi-muted dark:text-sumi-darkSubtle">
            已完成 {kataPct}%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder shadow-stationery">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>測驗總正確率</span>
            <span className="text-emerald-700 dark:text-emerald-400">
              {data.quizStats.totalAnswered > 0 ? `${accuracyPct}%` : '—'}
            </span>
          </div>
          <div className="mt-2 text-xs text-sumi-muted dark:text-sumi-darkSubtle space-y-0.5">
            <div>
              累計：{data.quizStats.totalCorrect} 對 / {data.quizStats.totalAnswered} 題
            </div>
            <div>完成測驗：{data.quizStats.sessionsCompleted} 次</div>
          </div>
        </div>
      </section>

      {/* Mistake Notebook (Compact) */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3.5">
          <div>
            <h3 className="text-base font-bold">錯題本（{mistakeList.length}）</h3>
            <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
              測驗答錯嘅假名會收錄於此，可直接練寫或啟動錯題專項測驗。
            </p>
          </div>
          {mistakeList.length > 0 && (
            <button
              type="button"
              onClick={() => onQuickLaunchQuiz('mistakes-rescue')}
              className="min-h-[42px] px-4 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>專攻錯題測驗</span>
            </button>
          )}
        </div>

        {mistakeList.length === 0 ? (
          <div className="p-5 rounded-xl bg-paper-muted/50 dark:bg-sumi-darkMuted/40 text-center text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle">
            目前未有錯題記錄，繼續保持！
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {mistakeList.map((rec) => {
              const [script, pairId] = rec.key.split(':') as [KanaScript, string];
              const pair = KANA_BY_ID[pairId];
              if (!pair) return null;
              const char = getCharFromPair(pair, script);
              return (
                <div
                  key={rec.key}
                  className="p-2.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-11 h-11 rounded-xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion flex items-center justify-center shrink-0">
                      <span className="jp-text text-2xl font-bold">{char}</span>
                    </div>
                    <div>
                      <div className="text-sm font-bold">
                        {pair.romaji}{' '}
                        <span className="text-xs font-normal text-sumi-muted">
                          ({script === 'hiragana' ? '平' : '片'})
                        </span>
                      </div>
                      <div className="text-xs text-vermilion">答錯 {rec.count} 次</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenPractice(pairId, script)}
                      aria-label={`練習 ${char}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg bg-paper-muted dark:bg-sumi-darkMuted hover:text-vermilion flex items-center justify-center"
                    >
                      <PenTool className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveMistake(rec.key)}
                      aria-label={`移除錯題 ${char}`}
                      title="已克服，移除錯題"
                      className="min-h-[40px] min-w-[40px] rounded-lg bg-paper-muted dark:bg-sumi-darkMuted hover:text-emerald-600 flex items-center justify-center"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Collapsible Cross-Device JSON Backup & Reset */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl shadow-stationery overflow-hidden">
        <button
          type="button"
          onClick={() => setShowBackupPanel((v) => !v)}
          className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between text-left hover:bg-paper-muted/40 dark:hover:bg-sumi-darkMuted/40 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-indigojp dark:text-indigojp-dark shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-bold">跨裝置 JSON 備份與進度重設</h3>
              <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle">
                所有進度保存在本機瀏覽器，換手機或電腦前可一鍵匯出／匯入 JSON
              </p>
            </div>
          </div>
          {showBackupPanel ? (
            <ChevronUp className="w-5 h-5 text-sumi-muted shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-sumi-muted shrink-0" />
          )}
        </button>

        {showBackupPanel && (
          <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-paper-border dark:border-sumi-darkBorder space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Export */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold">匯出進度</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => downloadProgressJson(data)}
                    className="min-h-[44px] px-4 rounded-xl bg-indigojp hover:bg-indigojp-hover dark:bg-indigojp-dark dark:text-sumi-darkBg text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>下載 JSON 檔案</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="min-h-[44px] px-4 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>複製 JSON</span>
                  </button>
                </div>
                {copyFeedback && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {copyFeedback}
                  </p>
                )}
              </div>

              {/* Import */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold">匯入進度</h4>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[42px] px-3.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>選擇 JSON 檔案匯入</span>
                </button>

                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={2}
                  placeholder="或直接於此貼上 JSON 備份內容..."
                  className="w-full p-2.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-vermilion/40"
                />
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={handleImportText}
                  className="min-h-[42px] px-4 rounded-xl bg-vermilion hover:bg-vermilion-hover disabled:opacity-40 text-white text-xs sm:text-sm font-semibold"
                >
                  確認匯入貼上的 JSON
                </button>
                {importStatus && (
                  <p
                    className={`text-xs font-medium ${
                      importStatus.type === 'success'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-vermilion'
                    }`}
                  >
                    {importStatus.message}
                  </p>
                )}
              </div>
            </div>

            {/* Reset Progress */}
            <div className="pt-4 border-t border-paper-border dark:border-sumi-darkBorder flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-vermilion flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4" />
                  重設所有學習進度
                </h4>
                <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                  清除掌握標記、錯題本、連續日數與測驗統計（保留介面字型與深淺色設定）。
                </p>
              </div>
              {!confirmResetStep ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetStep(true)}
                  className="min-h-[42px] px-4 rounded-xl border border-vermilion/50 text-vermilion hover:bg-vermilion-soft dark:hover:bg-vermilion-darkSoft text-xs sm:text-sm font-semibold shrink-0"
                >
                  重設進度
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmResetStep(false)}
                    className="min-h-[42px] px-3.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder text-xs font-medium"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmResetStep(false);
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>確定全部清空</span>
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
