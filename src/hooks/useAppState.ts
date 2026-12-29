import { useCallback, useEffect, useMemo, useState } from 'react';
import type { JpFontMode, StoredAppData, ThemeMode } from '../types';
import {
  SpeechAvailability,
  subscribeSpeechAvailability,
} from '../utils/speech';
import {
  bumpDailyActivity,
  createDefaultData,
  loadStoredData,
  sanitizeImportedData,
  saveStoredData,
} from '../utils/storage';

function applyKanaProgressDelta(
  prev: StoredAppData,
  key: string,
  delta: number
): { nextKanaProgress: Record<string, number>; nextMastered: string[] } {
  const prevVal =
    prev.kanaProgress[key] ?? (prev.mastered.includes(key) ? 100 : 0);
  let nextVal = prevVal;
  if (delta > 0) {
    nextVal = Math.min(100, Math.round(prevVal + delta));
  } else if (delta < 0) {
    nextVal = prevVal > 0 ? Math.max(10, Math.round(prevVal + delta)) : 0;
  }

  const nextKanaProgress: Record<string, number> = {
    ...prev.kanaProgress,
    [key]: nextVal,
  };

  let nextMastered = prev.mastered;
  if (nextVal >= 100) {
    if (!prev.mastered.includes(key)) {
      nextMastered = [...prev.mastered, key];
    }
  } else if (delta < 0) {
    if (prev.mastered.includes(key)) {
      nextMastered = prev.mastered.filter((k) => k !== key);
    }
  }

  return { nextKanaProgress, nextMastered };
}

export function useAppState() {
  const [data, setData] = useState<StoredAppData>(() => loadStoredData());
  const [speechStatus, setSpeechStatus] = useState<SpeechAvailability>('checking');

  // Persist to localStorage whenever data changes
  useEffect(() => {
    saveStoredData(data);
  }, [data]);

  // Apply light/dark theme class and JP font class to documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.classList.remove('jp-font-serif', 'jp-font-sans');
    root.classList.add(
      data.settings.jpFont === 'serif' ? 'jp-font-serif' : 'jp-font-sans'
    );
  }, [data.settings.theme, data.settings.jpFont]);

  // Subscribe to Japanese Web Speech availability
  useEffect(() => {
    return subscribeSpeechAvailability(setSpeechStatus);
  }, []);

  const masteredSet = useMemo(() => new Set(data.mastered), [data.mastered]);

  const masteredCounts = useMemo(() => {
    let hiragana = 0;
    let katakana = 0;
    for (const key of data.mastered) {
      if (key.startsWith('hiragana:')) hiragana++;
      else if (key.startsWith('katakana:')) katakana++;
    }
    return { hiragana, katakana, total: hiragana + katakana };
  }, [data.mastered]);

  const addKanaProgress = useCallback((key: string, delta: number) => {
    setData((prev) => {
      const { nextKanaProgress, nextMastered } = applyKanaProgressDelta(
        prev,
        key,
        delta
      );
      return {
        ...prev,
        mastered: nextMastered,
        kanaProgress: nextKanaProgress,
        daily: delta > 0 ? bumpDailyActivity(prev.daily, key) : prev.daily,
      };
    });
  }, []);

  const toggleMastered = useCallback((key: string) => {
    setData((prev) => {
      const exists = prev.mastered.includes(key);
      const nextMastered = exists
        ? prev.mastered.filter((k) => k !== key)
        : [...prev.mastered, key];
      return {
        ...prev,
        mastered: nextMastered,
        kanaProgress: {
          ...prev.kanaProgress,
          [key]: exists ? 0 : 100,
        },
        daily: !exists ? bumpDailyActivity(prev.daily, key) : prev.daily,
      };
    });
  }, []);

  const setMastered = useCallback((key: string, mastered: boolean) => {
    setData((prev) => {
      const exists = prev.mastered.includes(key);
      if (mastered) {
        if (exists && prev.kanaProgress[key] === 100) return prev;
        return {
          ...prev,
          mastered: exists ? prev.mastered : [...prev.mastered, key],
          kanaProgress: {
            ...prev.kanaProgress,
            [key]: 100,
          },
          daily: !exists ? bumpDailyActivity(prev.daily, key) : prev.daily,
        };
      }
      if (!exists && (prev.kanaProgress[key] ?? 0) === 0) return prev;
      return {
        ...prev,
        mastered: exists ? prev.mastered.filter((k) => k !== key) : prev.mastered,
        kanaProgress: {
          ...prev.kanaProgress,
          [key]: 0,
        },
      };
    });
  }, []);

  const markPracticed = useCallback((key: string) => {
    setData((prev) => ({
      ...prev,
      daily: bumpDailyActivity(prev.daily, key),
    }));
  }, []);

  const recordQuizAnswer = useCallback(
    (key: string, isCorrect: boolean, progressDelta?: number) => {
      setData((prev) => {
        const delta = progressDelta ?? (isCorrect ? 25 : -15);
        const { nextKanaProgress, nextMastered } = applyKanaProgressDelta(
          prev,
          key,
          delta
        );
        const nextStats = {
          ...prev.quizStats,
          totalAnswered: prev.quizStats.totalAnswered + 1,
          totalCorrect: prev.quizStats.totalCorrect + (isCorrect ? 1 : 0),
        };
        const nextMistakes = { ...prev.mistakes };
        if (!isCorrect) {
          const existing = nextMistakes[key];
          nextMistakes[key] = {
            key,
            count: existing ? existing.count + 1 : 1,
            lastMissedAt: new Date().toISOString(),
          };
        }
        return {
          ...prev,
          mastered: nextMastered,
          kanaProgress: nextKanaProgress,
          quizStats: nextStats,
          mistakes: nextMistakes,
          daily: bumpDailyActivity(prev.daily, key),
        };
      });
    },
    []
  );

  const recordQuizSessionComplete = useCallback(() => {
    setData((prev) => ({
      ...prev,
      quizStats: {
        ...prev.quizStats,
        sessionsCompleted: prev.quizStats.sessionsCompleted + 1,
      },
    }));
  }, []);

  const removeMistake = useCallback((key: string) => {
    setData((prev) => {
      const next = { ...prev.mistakes };
      delete next[key];
      return { ...prev, mistakes: next };
    });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'light' ? 'dark' : 'light',
      },
    }));
  }, []);

  const setJpFont = useCallback((jpFont: JpFontMode) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, jpFont },
    }));
  }, []);

  const toggleJpFont = useCallback(() => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        jpFont: prev.settings.jpFont === 'serif' ? 'sans' : 'serif',
      },
    }));
  }, []);

  const toggleAutoAdvanceQuiz = useCallback(() => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        autoAdvanceQuiz: !prev.settings.autoAdvanceQuiz,
      },
    }));
  }, []);

  const importJsonString = useCallback((rawText: string) => {
    const parsed = JSON.parse(rawText);
    const sanitized = sanitizeImportedData(parsed);
    setData(sanitized);
    return sanitized;
  }, []);

  const resetAllProgress = useCallback(() => {
    setData((prev) => ({
      ...createDefaultData(),
      settings: prev.settings,
    }));
  }, []);

  return {
    data,
    kanaProgress: data.kanaProgress,
    masteredSet,
    masteredCounts,
    speechStatus,
    addKanaProgress,
    toggleMastered,
    setMastered,
    markPracticed,
    recordQuizAnswer,
    recordQuizSessionComplete,
    removeMistake,
    setTheme,
    toggleTheme,
    setJpFont,
    toggleJpFont,
    toggleAutoAdvanceQuiz,
    importJsonString,
    resetAllProgress,
  };
}
