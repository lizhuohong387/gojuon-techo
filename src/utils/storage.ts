import type { StoredAppData } from '../types';

const STORAGE_KEY = 'gojuon-notebook:data:v1';
const LEGACY_STORAGE_KEY = 'gojuon_techo_data_v1';
export const DATA_VERSION = 1;

export function createDefaultData(): StoredAppData {
  return {
    version: DATA_VERSION,
    updatedAt: new Date().toISOString(),
    mastered: [],
    mistakes: {},
    quizStats: {
      totalAnswered: 0,
      totalCorrect: 0,
      sessionsCompleted: 0,
    },
    settings: {
      theme: 'light',
      jpFont: 'serif',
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
    return sanitizeImportedData(parsed);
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
  const mastered = Array.from(
    new Set(
      masteredRaw.filter(
        (item): item is string =>
          typeof item === 'string' && /^(hiragana|katakana):[a-z]+$/.test(item)
      )
    )
  );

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

  const st =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Record<string, unknown>)
      : {};
  const theme = st.theme === 'dark' ? 'dark' : 'light';
  const jpFont = st.jpFont === 'sans' ? 'sans' : 'serif';

  return {
    version: DATA_VERSION,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : fallback.updatedAt,
    mastered,
    mistakes,
    quizStats: {
      totalAnswered,
      totalCorrect,
      sessionsCompleted,
    },
    settings: {
      theme,
      jpFont,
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
