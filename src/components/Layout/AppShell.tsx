import React from 'react';
import {
  BookOpenCheck,
  Compass,
  Grid3X3,
  Moon,
  PenTool,
  Plane,
  Sun,
  Type,
} from 'lucide-react';
import type { AppTab, JpFontMode, ThemeMode } from '../../types';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  jpFont: JpFontMode;
  onToggleJpFont: () => void;
  masteredTotal: number;
  mistakeCount: number;
  streakDays: number;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'today', label: '今日手帖', shortLabel: '今日', icon: Compass },
  { id: 'chart', label: '五十音總表', shortLabel: '總表', icon: Grid3X3 },
  { id: 'practice', label: '筆順手寫', shortLabel: '手寫', icon: PenTool },
  { id: 'quiz', label: '綜合小測驗', shortLabel: '測驗', icon: BookOpenCheck },
  { id: 'travel', label: '旅遊短句卡', shortLabel: '旅遊', icon: Plane },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  jpFont,
  onToggleJpFont,
  masteredTotal,
  mistakeCount,
  streakDays,
  children,
}) => {
  const masteryPct = Math.round((masteredTotal / 92) * 100);

  return (
    <div className="stationery-bg min-h-[100dvh] flex flex-col lg:flex-row text-sumi dark:text-sumi-darkText">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-[100dvh] border-r border-paper-border dark:border-sumi-darkBorder bg-paper-card/90 dark:bg-sumi-darkCard/90 backdrop-blur-md">
        <div className="p-6 border-b border-paper-border/80 dark:border-sumi-darkBorder">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-vermilion text-paper flex items-center justify-center shadow-sm border border-vermilion/80 shrink-0">
              <span className="jp-text text-2xl font-bold leading-none">あ</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-wide leading-tight">
                五十音手帖
              </h1>
              <p className="text-xs text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                {streakDays > 0 ? `連續練習 ${streakDays} 日` : '日系文具假名練習簿'}
              </p>
            </div>
          </div>

          {/* Mini mastery bar */}
          <div className="mt-5 p-3 rounded-xl bg-paper-muted/70 dark:bg-sumi-darkMuted/70 border border-paper-border/70 dark:border-sumi-darkBorder">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-sumi-muted dark:text-sumi-darkSubtle font-medium">
                已掌握假名
              </span>
              <span className="font-semibold text-vermilion">
                {masteredTotal} / 92（{masteryPct}%）
              </span>
            </div>
            <div className="h-2 rounded-full bg-paper-border dark:bg-sumi-darkBorder overflow-hidden">
              <div
                className="h-full bg-vermilion rounded-full transition-all duration-300"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto" aria-label="主導覽">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[46px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-vermilion text-white shadow-sm'
                    : 'text-sumi dark:text-sumi-darkText hover:bg-paper-muted dark:hover:bg-sumi-darkMuted'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'today' && mistakeCount > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-vermilion-soft text-vermilion dark:bg-vermilion-darkSoft'
                    }`}
                  >
                    錯題 {mistakeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop Appearance Controls */}
        <div className="p-4 border-t border-paper-border/80 dark:border-sumi-darkBorder space-y-2">
          <button
            type="button"
            onClick={onToggleJpFont}
            className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium bg-paper-muted/80 dark:bg-sumi-darkMuted hover:bg-paper-border/60 dark:hover:bg-sumi-darkBorder transition-colors"
            title="切換日文字型（明朝體／黑體）"
          >
            <span className="flex items-center gap-2 text-sumi-muted dark:text-sumi-darkSubtle">
              <Type className="w-4 h-4" />
              日文字型
            </span>
            <span className="jp-text font-semibold text-indigojp dark:text-indigojp-dark">
              {jpFont === 'serif' ? '明朝體（襯線）' : '黑體（無襯線）'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium bg-paper-muted/80 dark:bg-sumi-darkMuted hover:bg-paper-border/60 dark:hover:bg-sumi-darkBorder transition-colors"
            title="切換淺色／深色模式"
          >
            <span className="flex items-center gap-2 text-sumi-muted dark:text-sumi-darkSubtle">
              {theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              介面風格
            </span>
            <span className="font-semibold">
              {theme === 'light' ? '和紙淺色' : '墨韻深色'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Header */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-paper-border dark:border-sumi-darkBorder bg-paper-card/92 dark:bg-sumi-darkCard/92 backdrop-blur-md">
        <div className="px-3.5 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectTab('today')}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-vermilion text-paper flex items-center justify-center shrink-0">
              <span className="jp-text text-lg font-bold leading-none">あ</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-wide leading-none truncate">
                五十音手帖
              </h1>
              <p className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle mt-0.5">
                已掌握 {masteredTotal}/92
                {streakDays > 0 ? ` · 連續 ${streakDays} 日` : ''}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleJpFont}
              aria-label="切換日文字型"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted text-xs font-semibold text-indigojp dark:text-indigojp-dark flex items-center justify-center gap-1 active:scale-95 transition-transform"
            >
              <span className="jp-text text-sm">{jpFont === 'serif' ? '明' : '黑'}</span>
              <span className="text-[11px]">{jpFont === 'serif' ? '明朝' : '黑體'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="切換淺色或深色模式"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-paper-muted dark:bg-sumi-darkMuted flex items-center justify-center active:scale-95 transition-transform"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 text-indigojp" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 min-w-0 w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3.5 lg:pt-7 pb-28 lg:pb-10">
        {children}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="手機底部導覽列"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-paper-border dark:border-sumi-darkBorder bg-paper-card/95 dark:bg-sumi-darkCard/95 backdrop-blur-md pb-safe shadow-[0_-4px_16px_rgba(31,36,33,0.06)]"
      >
        <div className="grid grid-cols-5 max-w-lg mx-auto px-1 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                  active
                    ? 'text-vermilion font-semibold'
                    : 'text-sumi-muted dark:text-sumi-darkSubtle'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] leading-none">{item.shortLabel}</span>
                {item.id === 'today' && mistakeCount > 0 && (
                  <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-vermilion" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
