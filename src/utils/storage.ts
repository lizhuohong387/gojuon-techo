import type { DailyActivity, StoredAppData } from '../types';

const STORAGE_KEY = 'gojuon-notebook:data:v1';
const LEGACY_STORAGE_KEY = 'gojuon_techo_data_v1';
export const DATA_VERSION = 3;

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function bumpDailyActivity(
  prev: DailyActivity,
  practicedKey?: string
): DailyActivity {
  const today = getLocalDateKey();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDate);

  let streakDays = prev.streakDays;
  let todayActions = prev.todayActions;

  if (prev.lastPracticeDate === today) {
    todayActions = prev.todayActions + 1;
    if (streakDays < 1) streakDays = 1;
  } else if (prev.lastPracticeDate === yesterday) {
    streakDays = prev.streakDays + 1;
    todayActions = 1;
  } else {
    streakDays = 1;
    todayActions = 1;
  }

  return {
    lastPracticeDate: today,
    streakDays,
    todayActions,
    lastPracticedKey: practicedKey ?? prev.lastPracticedKey,
  };
}

export function normalizeDailyForToday(daily: DailyActivity): DailyActivity {
  const today = getLocalDateKey();
  if (!daily.lastPracticeDate) return daily;

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDate);

  if (daily.lastPracticeDate === today) {
    return daily;
  }
  if (daily.lastPracticeDate === yesterday) {
    return { ...daily, todayActions: 0 };
  }
  return { ...daily, streakDays: 0, todayActions: 0 };
}

export function createDefaultData(): StoredAppData {
  return {
    version: DATA_VERSION,
    updatedAt: new Date().toISOString(),
    mastered: [],
    kanaProgress: {},
    mistakes: {},
    quizStats: {
      totalAnswered: 0,
      totalCorrect: 0,
      sessionsCompleted: 0,
    },
    daily: {
      lastPracticeDate: null,
      streakDays: 0,
      todayActions: 0,
    },
    settings: {
      theme: 'light',
      jpFont: 'serif',
      autoAdvanceQuiz: true,
    },
  };
}

export function loadStoredData(): StoredAppData {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeImportedData(parsed);
    return {
      ...sanitized,
      daily: normalizeDailyForToday(sanitized.daily),
    };
  } catch {
    return createDefaultData();
  }
}

export function saveStoredData(data: StoredAppData): void {
  try {
    const payload: StoredAppData = {
      ...data,
      version: DATA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function sanitizeImportedData(input: unknown): StoredAppData {
  const fallback = createDefaultData();
  if (!input || typeof input !== 'object') {
    throw new Error('JSON 格式不正確：根節點必須為物件。');
  }

  const obj = input as Record<string, unknown>;
  const masteredRaw = Array.isArray(obj.mastered) ? obj.mastered : [];
  const masteredSet = new Set(
    masteredRaw.filter(
      (item): item is string =>
        typeof item === 'string' && /^(hiragana|katakana):[a-z]+$/.test(item)
    )
  );

  const kanaProgress: Record<string, number> = {};
  if (
    obj.kanaProgress &&
    typeof obj.kanaProgress === 'object' &&
    !Array.isArray(obj.kanaProgress)
  ) {
    for (const [k, v] of Object.entries(obj.kanaProgress as Record<string, unknown>)) {
      if (!/^(hiragana|katakana):[a-z]+$/.test(k)) continue;
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      kanaProgress[k] = Math.max(0, Math.min(100, Math.round(v)));
    }
  }

  for (const key of masteredSet) {
    if (kanaProgress[key] === undefined || kanaProgress[key] < 100) {
      kanaProgress[key] = 100;
    }
  }
  for (const [key, value] of Object.entries(kanaProgress)) {
    if (value >= 100) {
      masteredSet.add(key);
    }
  }
  const mastered = Array.from(masteredSet);

  const mistakes: StoredAppData['mistakes'] = {};
  if (obj.mistakes && typeof obj.mistakes === 'object' && !Array.isArray(obj.mistakes)) {
    for (const [k, v] of Object.entries(obj.mistakes as Record<string, unknown>)) {
      if (!/^(hiragana|katakana):[a-z]+$/.test(k)) continue;
      if (!v || typeof v !== 'object') continue;
      const rec = v as Record<string, unknown>;
      const count = typeof rec.count === 'number' && rec.count > 0 ? Math.floor(rec.count) : 1;
      const lastMissedAt =
        typeof rec.lastMissedAt === 'string' ? rec.lastMissedAt : new Date().toISOString();
      mistakes[k] = { key: k, count, lastMissedAt };
    }
  }

  const qs =
    obj.quizStats && typeof obj.quizStats === 'object'
      ? (obj.quizStats as Record<string, unknown>)
      : {};
  const totalAnswered =
    typeof qs.totalAnswered === 'number' && qs.totalAnswered >= 0
      ? Math.floor(qs.totalAnswered)
      : 0;
  const totalCorrectRaw =
    typeof qs.totalCorrect === 'number' && qs.totalCorrect >= 0
      ? Math.floor(qs.totalCorrect)
      : 0;
  const totalCorrect = Math.min(totalCorrectRaw, totalAnswered);
  const sessionsCompleted =
    typeof qs.sessionsCompleted === 'number' && qs.sessionsCompleted >= 0
      ? Math.floor(qs.sessionsCompleted)
      : 0;

  const dl =
    obj.daily && typeof obj.daily === 'object'
      ? (obj.daily as Record<string, unknown>)
      : {};
  const lastPracticeDate =
    typeof dl.lastPracticeDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dl.lastPracticeDate)
      ? dl.lastPracticeDate
      : null;
  const streakDays =
    typeof dl.streakDays === 'number' && dl.streakDays >= 0 ? Math.floor(dl.streakDays) : 0;
  const todayActions =
    typeof dl.todayActions === 'number' && dl.todayActions >= 0 ? Math.floor(dl.todayActions) : 0;
  const lastPracticedKey =
    typeof dl.lastPracticedKey === 'string' && /^(hiragana|katakana):[a-z]+$/.test(dl.lastPracticedKey)
      ? dl.lastPracticedKey
      : undefined;

  const st =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Record<string, unknown>)
      : {};
  const theme = st.theme === 'dark' ? 'dark' : 'light';
  const jpFont = st.jpFont === 'sans' ? 'sans' : 'serif';
  const autoAdvanceQuiz = typeof st.autoAdvanceQuiz === 'boolean' ? st.autoAdvanceQuiz : true;

  return {
    version: DATA_VERSION,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : fallback.updatedAt,
    mastered,
    kanaProgress,
    mistakes,
    quizStats: {
      totalAnswered,
      totalCorrect,
      sessionsCompleted,
    },
    daily: {
      lastPracticeDate,
      streakDays,
      todayActions,
      lastPracticedKey,
    },
    settings: {
      theme,
      jpFont,
      autoAdvanceQuiz,
    },
  };
}

export function exportDataAsJsonString(data: StoredAppData): string {
  return JSON.stringify(
    {
      ...data,
      version: DATA_VERSION,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function downloadProgressJson(data: StoredAppData): void {
  const json = exportDataAsJsonString(data);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `gojuon-techo-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
