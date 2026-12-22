import React, { useRef, useState } from 'react';
import {
  BookOpenCheck,
  Check,
  Copy,
  Download,
  PenTool,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { KANA_BY_ID, getCharFromPair } from '../../data/kanaData';
import type { KanaScript, StoredAppData } from '../../types';
import {
  downloadProgressJson,
  exportDataAsJsonString,
} from '../../utils/storage';

interface ProgressViewProps {
  data: StoredAppData;
  masteredCounts: { hiragana: number; katakana: number; total: number };
  onOpenPractice: (pairId: string, script: KanaScript) => void;
  onStartMistakeQuiz: () => void;
  onRemoveMistake: (key: string) => void;
  onImportJson: (raw: string) => void;
  onResetAll: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  data,
  masteredCounts,
  onOpenPractice,
  onStartMistakeQuiz,
  onRemoveMistake,
  onImportJson,
  onResetAll,
}) => {
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hiraPct = Math.round((masteredCounts.hiragana / 46) * 100);
  const kataPct = Math.round((masteredCounts.katakana / 46) * 100);
  const accuracyPct =
    data.quizStats.totalAnswered > 0
      ? Math.round(
          (data.quizStats.totalCorrect / data.quizStats.totalAnswered) * 100
        )
      : 0;

  const mistakeList = Object.values(data.mistakes).sort(
    (a, b) => b.count - a.count
  );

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
      setImportStatus({
        type: 'success',
        message: '成功匯入學習進度與設定！',
      });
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
            err instanceof Error
              ? `檔案匯入失敗：${err.message}`
              : '檔案格式不正確。',
        });
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      {/* Mastery & Accuracy Overview */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-6 shadow-stationery">
        <h2 className="text-xl sm:text-2xl font-bold tracking-wide">
          學習進度與跨裝置備份
        </h2>
        <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-darkSubtle mt-1">
          所有資料保存於本機瀏覽器本機儲存空間，支援離線使用並可透過 JSON 手動同步電腦與手機記錄。
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Hiragana Bar */}
          <div className="p-4 rounded-2xl bg-paper/80 dark:bg-sumi-darkBg/60 border border-paper-border dark:border-sumi-darkBorder">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>平假名掌握度</span>
              <span className="text-vermilion">{masteredCounts.hiragana} / 46</span>
            </div>
            <div className="mt-2.5 h-2.5 rounded-full bg-paper-muted dark:bg-sumi-darkMuted overflow-hidden">
              <div
                className="h-full bg-vermilion rounded-full transition-all duration-300"
                style={{ width: `${hiraPct}%` }}
              />
            </div>
            <div className="mt-1.5 text-xs text-sumi-muted dark:text-sumi-darkSubtle">
              已完成 {hiraPct}%
            </div>
          </div>

          {/* Katakana Bar */}
          <div className="p-4 rounded-2xl bg-paper/80 dark:bg-sumi-darkBg/60 border border-paper-border dark:border-sumi-darkBorder">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>片假名掌握度</span>
              <span className="text-indigojp dark:text-indigojp-dark">
                {masteredCounts.katakana} / 46
              </span>
            </div>
            <div className="mt-2.5 h-2.5 rounded-full bg-paper-muted dark:bg-sumi-darkMuted overflow-hidden">
              <div
                className="h-full bg-indigojp dark:bg-indigojp-dark rounded-full transition-all duration-300"
                style={{ width: `${kataPct}%` }}
              />
            </div>
            <div className="mt-1.5 text-xs text-sumi-muted dark:text-sumi-darkSubtle">
              已完成 {kataPct}%
            </div>
          </div>

          {/* Quiz Accuracy */}
          <div className="p-4 rounded-2xl bg-paper/80 dark:bg-sumi-darkBg/60 border border-paper-border dark:border-sumi-darkBorder">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>測驗總正確率</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {data.quizStats.totalAnswered > 0 ? `${accuracyPct}%` : '—'}
              </span>
            </div>
            <div className="mt-2.5 text-xs text-sumi-muted dark:text-sumi-darkSubtle space-y-1">
              <div>
                累計作答：{data.quizStats.totalCorrect} 對 / {data.quizStats.totalAnswered} 題
              </div>
              <div>完成測驗次數：{data.quizStats.sessionsCompleted} 次</div>
            </div>
          </div>
        </div>
      </section>

      {/* Mistake Notebook */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-6 shadow-stationery">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold">
              錯題本（{mistakeList.length}）
            </h3>
            <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
              測驗答錯嘅假名會自動收錄於此，可直接跳轉練寫或發起錯題專項測驗。
            </p>
          </div>
          {mistakeList.length > 0 && (
            <button
              type="button"
              onClick={onStartMistakeQuiz}
              className="min-h-[44px] px-4 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>專攻錯題測驗</span>
            </button>
          )}
        </div>

        {mistakeList.length === 0 ? (
          <div className="p-6 rounded-xl bg-paper-muted/50 dark:bg-sumi-darkMuted/40 text-center text-sm text-sumi-muted dark:text-sumi-darkSubtle">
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
                  className="p-3 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg/60 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-vermilion-soft dark:bg-vermilion-darkSoft text-vermilion flex items-center justify-center shrink-0">
                      <span className="jp-text text-2xl font-bold">{char}</span>
                    </div>
                    <div>
                      <div className="text-sm font-bold">
                        {pair.romaji}{' '}
                        <span className="text-xs font-normal text-sumi-muted dark:text-sumi-darkSubtle">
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
                      aria-label={`從錯題本移除 ${char}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg bg-paper-muted dark:bg-sumi-darkMuted hover:text-emerald-600 flex items-center justify-center"
                      title="已克服，移除錯題"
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

      {/* Export / Import Backup & Reset */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Export */}
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery space-y-3">
          <h3 className="text-base font-bold">匯出進度（備份到其他裝置）</h3>
          <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle leading-relaxed">
            下載 JSON 備份檔案或複製純文字 JSON，再傳送到手機／電腦貼上匯入即可同步進度。
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => downloadProgressJson(data)}
              className="min-h-[46px] px-4 rounded-xl bg-indigojp hover:bg-indigojp-hover dark:bg-indigojp-dark dark:text-sumi-darkBg text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>下載 JSON 檔案</span>
            </button>
            <button
              type="button"
              onClick={handleCopyJson}
              className="min-h-[46px] px-4 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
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
        </section>

        {/* Import */}
        <section className="bg-paper-card dark:bg-sumi-darkCard border border-paper-border dark:border-sumi-darkBorder rounded-2xl p-4 sm:p-5 shadow-stationery space-y-3">
          <h3 className="text-base font-bold">匯入進度（還原備份）</h3>
          <div className="flex flex-wrap gap-2">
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
              className="min-h-[44px] px-4 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>選擇 JSON 檔案匯入</span>
            </button>
          </div>

          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={3}
            placeholder="或直接於此貼上先前複製的 JSON 備份內容..."
            className="w-full p-3 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper/70 dark:bg-sumi-darkBg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-vermilion/40"
          />

          <button
            type="button"
            disabled={!pasteText.trim()}
            onClick={handleImportText}
            className="min-h-[44px] px-4 rounded-xl bg-vermilion hover:bg-vermilion-hover disabled:opacity-40 text-white text-sm font-semibold"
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
        </section>
      </div>

      {/* Danger Zone: Reset Progress with Two-Step Confirmation */}
      <section className="bg-paper-card dark:bg-sumi-darkCard border border-vermilion/30 rounded-2xl p-4 sm:p-5 shadow-stationery">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-vermilion flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" />
              重設所有學習進度
            </h3>
            <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
              清除已掌握標記、錯題本及測驗統計（保留你的字型與深淺色介面設定）。
            </p>
          </div>

          {!confirmResetStep ? (
            <button
              type="button"
              onClick={() => setConfirmResetStep(true)}
              className="min-h-[44px] px-4 rounded-xl border border-vermilion/50 text-vermilion hover:bg-vermilion-soft dark:hover:bg-vermilion-darkSoft text-sm font-semibold shrink-0"
            >
              重設進度
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmResetStep(false)}
                className="min-h-[44px] px-3.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder text-xs sm:text-sm font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmResetStep(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>確定全部清空</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
