import { useCallback, useEffect, useMemo, useState } from 'react';
import type { JpFontMode, StoredAppData, ThemeMode } from '../types';
import {
  SpeechAvailability,
  subscribeSpeechAvailability,
} from '../utils/speech';
import {
  createDefaultData,
  loadStoredData,
  sanitizeImportedData,
  saveStoredData,
} from '../utils/storage';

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

  const toggleMastered = useCallback((key: string) => {
    setData((prev) => {
      const exists = prev.mastered.includes(key);
      const nextMastered = exists
        ? prev.mastered.filter((k) => k !== key)
        : [...prev.mastered, key];
      return { ...prev, mastered: nextMastered };
    });
  }, []);

  const setMastered = useCallback((key: string, mastered: boolean) => {
    setData((prev) => {
      const exists = prev.mastered.includes(key);
      if (mastered && !exists) {
        return { ...prev, mastered: [...prev.mastered, key] };
      }
      if (!mastered && exists) {
        return { ...prev, mastered: prev.mastered.filter((k) => k !== key) };
      }
      return prev;
    });
  }, []);

  const recordQuizAnswer = useCallback((key: string, isCorrect: boolean) => {
    setData((prev) => {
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
        quizStats: nextStats,
        mistakes: nextMistakes,
      };
    });
  }, []);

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

  const importJsonString = useCallback((rawText: string) => {
    const parsed = JSON.parse(rawText);
    const sanitized = sanitizeImportedData(parsed);
    setData(sanitized);
    return sanitized;
  }, []);

  const resetAllProgress = useCallback(() => {
    setData((prev) => ({
      ...createDefaultData(),
      settings: prev.settings, // preserve user's visual theme/font preferences
    }));
  }, []);

  return {
    data,
    masteredSet,
    masteredCounts,
    speechStatus,
    toggleMastered,
    setMastered,
    recordQuizAnswer,
    recordQuizSessionComplete,
    removeMistake,
    setTheme,
    toggleTheme,
    setJpFont,
    toggleJpFont,
    importJsonString,
    resetAllProgress,
  };
}
