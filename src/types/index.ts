export type KanaScript = 'hiragana' | 'katakana';
export type ChartDisplayMode = 'hiragana' | 'katakana' | 'both';
export type JpFontMode = 'serif' | 'sans';
export type ThemeMode = 'light' | 'dark';
export type AppTab = 'today' | 'chart' | 'practice' | 'quiz' | 'travel';

export type GojuonRowKey =
  | 'a'
  | 'ka'
  | 'sa'
  | 'ta'
  | 'na'
  | 'ha'
  | 'ma'
  | 'ya'
  | 'ra'
  | 'wa'
  | 'n';

export type VowelColIndex = 0 | 1 | 2 | 3 | 4; // 0:あ列, 1:い列, 2:う列, 3:え列, 4:お列

export interface TravelWordSample {
  word: string;
  reading: string;
  romaji: string;
  meaning: string;
}

export interface KanaPair {
  id: string; // e.g., 'a', 'shi', 'tsu', 'n'
  row: GojuonRowKey;
  rowLabel: string; // e.g., 'あ行'
  col: VowelColIndex;
  romaji: string;
  hiragana: string;
  katakana: string;
  hiraganaHex: string; // 5-digit lowercase hex, e.g. '03042'
  katakanaHex: string; // 5-digit lowercase hex, e.g. '030a2'
  hiraganaMnemonic: string;
  katakanaMnemonic: string;
  travelWord: TravelWordSample;
}

export interface ExtendedKanaEntry {
  hiragana: string;
  katakana: string;
  romaji: string;
  col: number;
}

export interface ExtendedKanaRow {
  rowLabel: string;
  entries: (ExtendedKanaEntry | null)[];
}

export interface ConfusableMember {
  char: string;
  pairId: string;
  script: KanaScript;
  romaji: string;
  tip: string;
  strokeDirection: string;
}

export interface ConfusableGroup {
  id: string;
  title: string;
  script: KanaScript;
  summary: string;
  members: ConfusableMember[];
}

export type TravelCategoryId = 'dining' | 'transport' | 'shopping';

export interface KanaSegment {
  text: string;
  isKatakana?: boolean;
}

export interface KatakanaBreakdownItem {
  word: string;
  reading: string;
  meaning: string;
}

export interface TravelPhrase {
  id: string;
  category: TravelCategoryId;
  chinese: string;
  japanese: string;
  kanaSegments: KanaSegment[];
  romaji: string;
  katakanaBreakdown: KatakanaBreakdownItem[];
  note?: string;
}

export type QuizQuestionType =
  | 'kana-to-romaji'
  | 'romaji-to-kana'
  | 'type-romaji'
  | 'audio-to-kana'
  | 'travel-context';

export type QuizMode = 'standard' | 'matching' | 'handwriting';
export type QuizScopeMode = 'rows' | 'confusable' | 'mistakes-unmastered';
export type QuizScriptFilter = 'hiragana' | 'katakana' | 'mixed';

export type QuizQuickLaunchId =
  | 'daily-warmup'
  | 'confusable-drill'
  | 'mistakes-rescue'
  | 'type-romaji-sprint'
  | 'matching-game'
  | 'handwriting-recall';

export interface QuizConfig {
  mode: QuizMode;
  scopeMode: QuizScopeMode;
  selectedRows: GojuonRowKey[];
  scriptFilter: QuizScriptFilter;
  questionCount: 5 | 10 | 20;
  enabledTypes: QuizQuestionType[];
}

export interface QuizOption {
  id: string;
  label: string;
  sublabel?: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  promptTitle: string;
  promptMain: string;
  promptSub?: string;
  audioText?: string;
  targetChar: string; // e.g., 'あ' or 'シ'
  targetKey: string; // e.g., 'hiragana:a' or 'katakana:shi'
  targetHex: string;
  targetRomaji: string;
  acceptedRomaji?: string[]; // for type-romaji mode
  explanation: string;
  options: QuizOption[];
}

export interface MatchingPairItem {
  key: string; // `${script}:${pairId}`
  char: string;
  romaji: string;
  script: KanaScript;
  pairId: string;
}

export interface HandwritingQuizItem {
  id: string;
  key: string;
  pairId: string;
  script: KanaScript;
  char: string;
  hex: string;
  romaji: string;
  rowLabel: string;
  mnemonic: string;
  travelWord: TravelWordSample;
}

export interface MistakeRecord {
  key: string; // `${script}:${pairId}`
  count: number;
  lastMissedAt: string;
}

export interface QuizStats {
  totalAnswered: number;
  totalCorrect: number;
  sessionsCompleted: number;
}

export interface DailyActivity {
  lastPracticeDate: string | null; // YYYY-MM-DD local date
  streakDays: number;
  todayActions: number;
  lastPracticedKey?: string; // `${script}:${pairId}`
}

export interface AppSettings {
  theme: ThemeMode;
  jpFont: JpFontMode;
  autoAdvanceQuiz: boolean;
}

export interface StoredAppData {
  version: number;
  updatedAt: string;
  mastered: string[]; // array of `${script}:${pairId}`
  kanaProgress: Record<string, number>; // `${script}:${pairId}` -> 0..100
  mistakes: Record<string, MistakeRecord>;
  quizStats: QuizStats;
  daily: DailyActivity;
  settings: AppSettings;
}
