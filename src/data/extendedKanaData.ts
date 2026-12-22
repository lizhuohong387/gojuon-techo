import type { ExtendedKanaRow } from '../types';

// 濁音（20 音，每行橫向 5 列：あ、い、う、え、お）
export const DAKUON_ROWS: ExtendedKanaRow[] = [
  {
    rowLabel: 'が行',
    entries: [
      { hiragana: 'が', katakana: 'ガ', romaji: 'ga', col: 0 },
      { hiragana: 'ぎ', katakana: 'ギ', romaji: 'gi', col: 1 },
      { hiragana: 'ぐ', katakana: 'グ', romaji: 'gu', col: 2 },
      { hiragana: 'げ', katakana: 'ゲ', romaji: 'ge', col: 3 },
      { hiragana: 'ご', katakana: 'ゴ', romaji: 'go', col: 4 },
    ],
  },
  {
    rowLabel: 'ざ行',
    entries: [
      { hiragana: 'ざ', katakana: 'ザ', romaji: 'za', col: 0 },
      { hiragana: 'じ', katakana: 'ジ', romaji: 'ji', col: 1 },
      { hiragana: 'ず', katakana: 'ズ', romaji: 'zu', col: 2 },
      { hiragana: 'ぜ', katakana: 'ゼ', romaji: 'ze', col: 3 },
      { hiragana: 'ぞ', katakana: 'ゾ', romaji: 'zo', col: 4 },
    ],
  },
  {
    rowLabel: 'だ行',
    entries: [
      { hiragana: 'だ', katakana: 'ダ', romaji: 'da', col: 0 },
      { hiragana: 'ぢ', katakana: 'ヂ', romaji: 'ji (di)', col: 1 },
      { hiragana: 'づ', katakana: 'ヅ', romaji: 'zu (du)', col: 2 },
      { hiragana: 'で', katakana: 'デ', romaji: 'de', col: 3 },
      { hiragana: 'ど', katakana: 'ド', romaji: 'do', col: 4 },
    ],
  },
  {
    rowLabel: 'ば行',
    entries: [
      { hiragana: 'ば', katakana: 'バ', romaji: 'ba', col: 0 },
      { hiragana: 'び', katakana: 'ビ', romaji: 'bi', col: 1 },
      { hiragana: 'ぶ', katakana: 'ブ', romaji: 'bu', col: 2 },
      { hiragana: 'べ', katakana: 'ベ', romaji: 'be', col: 3 },
      { hiragana: 'ぼ', katakana: 'ボ', romaji: 'bo', col: 4 },
    ],
  },
];

// 半濁音（5 音，每行橫向 5 列）
export const HANDAKUON_ROWS: ExtendedKanaRow[] = [
  {
    rowLabel: 'ぱ行',
    entries: [
      { hiragana: 'ぱ', katakana: 'パ', romaji: 'pa', col: 0 },
      { hiragana: 'ぴ', katakana: 'ピ', romaji: 'pi', col: 1 },
      { hiragana: 'ぷ', katakana: 'プ', romaji: 'pu', col: 2 },
      { hiragana: 'ぺ', katakana: 'ペ', romaji: 'pe', col: 3 },
      { hiragana: 'ぽ', katakana: 'ポ', romaji: 'po', col: 4 },
    ],
  },
];

// 拗音（33 音，每行橫向 3 列：ゃ列、ゅ列、ょ列）
export const YOUON_COLUMNS = [
  { col: 0, label: 'ゃ列', romaji: 'ya' },
  { col: 1, label: 'ゅ列', romaji: 'yu' },
  { col: 2, label: 'ょ列', romaji: 'yo' },
];

export const YOUON_ROWS: ExtendedKanaRow[] = [
  {
    rowLabel: 'きゃ行',
    entries: [
      { hiragana: 'きゃ', katakana: 'キャ', romaji: 'kya', col: 0 },
      { hiragana: 'きゅ', katakana: 'キュ', romaji: 'kyu', col: 1 },
      { hiragana: 'きょ', katakana: 'キョ', romaji: 'kyo', col: 2 },
    ],
  },
  {
    rowLabel: 'しゃ行',
    entries: [
      { hiragana: 'しゃ', katakana: 'シャ', romaji: 'sha', col: 0 },
      { hiragana: 'しゅ', katakana: 'シュ', romaji: 'shu', col: 1 },
      { hiragana: 'しょ', katakana: 'ショ', romaji: 'sho', col: 2 },
    ],
  },
  {
    rowLabel: 'ちゃ行',
    entries: [
      { hiragana: 'ちゃ', katakana: 'チャ', romaji: 'cha', col: 0 },
      { hiragana: 'ちゅ', katakana: 'チュ', romaji: 'chu', col: 1 },
      { hiragana: 'ちょ', katakana: 'チョ', romaji: 'cho', col: 2 },
    ],
  },
  {
    rowLabel: 'にゃ行',
    entries: [
      { hiragana: 'にゃ', katakana: 'ニャ', romaji: 'nya', col: 0 },
      { hiragana: 'にゅ', katakana: 'ニュ', romaji: 'nyu', col: 1 },
      { hiragana: 'にょ', katakana: 'ニョ', romaji: 'nyo', col: 2 },
    ],
  },
  {
    rowLabel: 'ひゃ行',
    entries: [
      { hiragana: 'ひゃ', katakana: 'ヒャ', romaji: 'hya', col: 0 },
      { hiragana: 'ひゅ', katakana: 'ヒュ', romaji: 'hyu', col: 1 },
      { hiragana: 'ひょ', katakana: 'ヒョ', romaji: 'hyo', col: 2 },
    ],
  },
  {
    rowLabel: 'みゃ行',
    entries: [
      { hiragana: 'みゃ', katakana: 'ミャ', romaji: 'mya', col: 0 },
      { hiragana: 'みゅ', katakana: 'ミュ', romaji: 'myu', col: 1 },
      { hiragana: 'みょ', katakana: 'ミョ', romaji: 'myo', col: 2 },
    ],
  },
  {
    rowLabel: 'りゃ行',
    entries: [
      { hiragana: 'りゃ', katakana: 'リャ', romaji: 'rya', col: 0 },
      { hiragana: 'りゅ', katakana: 'リュ', romaji: 'ryu', col: 1 },
      { hiragana: 'りょ', katakana: 'リョ', romaji: 'ryo', col: 2 },
    ],
  },
  {
    rowLabel: 'ぎゃ行',
    entries: [
      { hiragana: 'ぎゃ', katakana: 'ギャ', romaji: 'gya', col: 0 },
      { hiragana: 'ぎゅ', katakana: 'ギュ', romaji: 'gyu', col: 1 },
      { hiragana: 'ぎょ', katakana: 'ギョ', romaji: 'gyo', col: 2 },
    ],
  },
  {
    rowLabel: 'じゃ行',
    entries: [
      { hiragana: 'じゃ', katakana: 'ジャ', romaji: 'ja', col: 0 },
      { hiragana: 'じゅ', katakana: 'ジュ', romaji: 'ju', col: 1 },
      { hiragana: 'じょ', katakana: 'ジョ', romaji: 'jo', col: 2 },
    ],
  },
  {
    rowLabel: 'びゃ行',
    entries: [
      { hiragana: 'びゃ', katakana: 'ビャ', romaji: 'bya', col: 0 },
      { hiragana: 'びゅ', katakana: 'ビュ', romaji: 'byu', col: 1 },
      { hiragana: 'びょ', katakana: 'ビョ', romaji: 'byo', col: 2 },
    ],
  },
  {
    rowLabel: 'ぴゃ行',
    entries: [
      { hiragana: 'ぴゃ', katakana: 'ピャ', romaji: 'pya', col: 0 },
      { hiragana: 'ぴゅ', katakana: 'ピュ', romaji: 'pyu', col: 1 },
      { hiragana: 'ぴょ', katakana: 'ピョ', romaji: 'pyo', col: 2 },
    ],
  },
];
