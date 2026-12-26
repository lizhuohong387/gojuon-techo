import { CONFUSABLE_GROUPS, CONFUSABLE_KEY_SET } from '../data/confusableData';
import {
  KANA_BY_ID,
  KANA_LIST,
  getCharFromPair,
  getHexFromPair,
  getKanaKey,
  getMnemonicFromPair,
} from '../data/kanaData';
import type {
  HandwritingQuizItem,
  KanaPair,
  KanaScript,
  MatchingPairItem,
  MistakeRecord,
  QuizConfig,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
} from '../types';

export interface CandidateItem {
  pair: KanaPair;
  script: KanaScript;
  key: string;
}

const ACCEPTED_ROMAJI_MAP: Record<string, string[]> = {
  shi: ['shi', 'si'],
  chi: ['chi', 'ti'],
  tsu: ['tsu', 'tu'],
  fu: ['fu', 'hu'],
  wo: ['wo', 'o'],
  n: ['n', 'nn'],
};

export function getAcceptedRomajiList(pair: KanaPair): string[] {
  if (ACCEPTED_ROMAJI_MAP[pair.id]) {
    return ACCEPTED_ROMAJI_MAP[pair.id];
  }
  return [pair.romaji.split(' ')[0].toLowerCase()];
}

interface TravelContextTemplate {
  id: string;
  promptMain: string;
  promptSub: string;
  targetPairId: string;
  targetScript: KanaScript;
  correctOption: string;
  distractors: string[];
  explanation: string;
}

const TRAVEL_CONTEXT_BANK: TravelContextTemplate[] = [
  {
    id: 'tc-taxi',
    promptMain: '日本搭的士嘅外來語「タクシー」，入面邊個片假名讀作 shi？',
    promptSub: '留意三點水方向，唔好同「ツ」撈亂',
    targetPairId: 'shi',
    targetScript: 'katakana',
    correctOption: 'シ',
    distractors: ['ツ', 'ソ', 'ン'],
    explanation: '「タクシー (takushī)」意為的士。「シ」兩點偏橫排、最後一筆由左下向上挑。',
  },
  {
    id: 'tc-softcream',
    promptMain: '甜品店買軟雪糕寫作「＿フトクリーム」，空格應填邊個假名（so）？',
    promptSub: '日本旅遊必食軟雪糕（sofutokurīmu）',
    targetPairId: 'so',
    targetScript: 'katakana',
    correctOption: 'ソ',
    distractors: ['ン', 'ツ', 'シ'],
    explanation: '「ソフトクリーム」係軟雪糕。「ソ (so)」第 2 筆由右上向下撇，與「ン (n)」相反。',
  },
  {
    id: 'tc-konbini',
    promptMain: '日本便利店「コ＿ビニ」入面，邊個片假名讀作鼻音 n？',
    promptSub: '24 小時便利店（konbini）',
    targetPairId: 'n',
    targetScript: 'katakana',
    correctOption: 'ン',
    distractors: ['ソ', 'シ', 'ノ'],
    explanation: '「コンビニ (konbini)」係便利店。「ン (n)」由左下向上挑起。',
  },
  {
    id: 'tc-cake',
    promptMain: '咖啡店餐牌上「＿ーキ」代表蛋糕（kēki），空格應填邊個字？',
    promptSub: '分辨「ク (ku)」與「ケ (ke)」',
    targetPairId: 'ke',
    targetScript: 'katakana',
    correctOption: 'ケ',
    distractors: ['ク', 'タ', 'ワ'],
    explanation: '「ケーキ (kēki)」係蛋糕。「ケ」有 3 筆，中間橫線再多一筆長撇。',
  },
  {
    id: 'tc-ice',
    promptMain: '想點凍飲或雪糕「＿イス（aisu）」，開頭應該係邊個假名？',
    promptSub: '分辨「ア (a)」與「マ (ma)」',
    targetPairId: 'a',
    targetScript: 'katakana',
    correctOption: 'ア',
    distractors: ['マ', 'ヤ', 'カ'],
    explanation: '「アイス (aisu)」意為冰／雪糕。「ア」第 2 筆向下微彎撇，不像「マ」是短斜點。',
  },
  {
    id: 'tc-hotel',
    promptMain: '問路搵酒店「ホテル」，入面嘅「ホ」讀音係乜？',
    promptSub: '酒店（hoteru）',
    targetPairId: 'ho',
    targetScript: 'katakana',
    correctOption: 'ho',
    distractors: ['ha', 'ma', 'to'],
    explanation: '「ホテル (hoteru)」即係酒店，「ホ」字形似「木」配兩短點，讀 ho。',
  },
  {
    id: 'tc-menu',
    promptMain: '喺餐廳睇餐牌「＿ニュー（menyū）」，開頭應該填邊個假名？',
    promptSub: '餐牌／菜單（menyū）',
    targetPairId: 'me',
    targetScript: 'katakana',
    correctOption: 'メ',
    distractors: ['ナ', 'ヌ', 'ノ'],
    explanation: '「メニュー (menyū)」意為餐牌。「メ」似一個斜放嘅交叉，讀 me。',
  },
  {
    id: 'tc-receipt',
    promptMain: '結帳拎收據寫作「＿シート（reshīto）」，邊個字讀 re？',
    promptSub: '收據／單據（reshīto）',
    targetPairId: 're',
    targetScript: 'katakana',
    correctOption: 'レ',
    distractors: ['ル', 'シ', 'ム'],
    explanation: '「レシート (reshīto)」即係收據。「レ」一筆豎挑，似一個剔號。',
  },
  {
    id: 'tc-wasabi',
    promptMain: '食壽司常見嘅山葵／芥末「＿さび（wasabi）」，空格係邊個平假名？',
    promptSub: '分辨「わ / ね / れ」三兄弟',
    targetPairId: 'wa',
    targetScript: 'hiragana',
    correctOption: 'わ',
    distractors: ['ね', 'れ', 'ぬ'],
    explanation: '「わさび (wasabi)」係芥末。「わ」右邊係圓潤大弧度向內收。',
  },
  {
    id: 'tc-nedan',
    promptMain: '購物想知價錢「＿だん（nedan）」，開頭係邊個打咗個細圈嘅平假名？',
    promptSub: '價錢（nedan）',
    targetPairId: 'ne',
    targetScript: 'hiragana',
    correctOption: 'ね',
    distractors: ['わ', 'れ', 'ぬ'],
    explanation: '「ねだん (nedan)」意為價錢。「ね」尾端向內捲一個細圈。',
  },
  {
    id: 'tc-fukuro',
    promptMain: '便利店膠袋「ふく＿（fukuro）」，結尾冇打圈嘅字係邊個？',
    promptSub: '分辨「る (ru)」與「ろ (ro)」',
    targetPairId: 'ro',
    targetScript: 'hiragana',
    correctOption: 'ろ',
    distractors: ['る', 'そ', 'ち'],
    explanation: '「ふくろ (fukuro)」意為膠袋。「ろ」底部冇圈，乾淨收尾。',
  },
  {
    id: 'tc-locker',
    promptMain: '車站儲物櫃「＿ッカー（rokkā）」，開頭似「口」字嘅片假名係？',
    promptSub: '儲物櫃（rokkā）',
    targetPairId: 'ro',
    targetScript: 'katakana',
    correctOption: 'ロ',
    distractors: ['コ', 'ヨ', 'ユ'],
    explanation: '「ロッカー (rokkā)」係儲物櫃。「ロ」係完整封口嘅四方形。',
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getConfusablePartnerChars(targetKey: string, script: KanaScript): KanaPair[] {
  const partners: KanaPair[] = [];
  for (const group of CONFUSABLE_GROUPS) {
    if (group.script !== script) continue;
    if (group.members.some((m) => `${m.script}:${m.pairId}` === targetKey)) {
      for (const m of group.members) {
        if (`${m.script}:${m.pairId}` !== targetKey && KANA_BY_ID[m.pairId]) {
          partners.push(KANA_BY_ID[m.pairId]);
        }
      }
    }
  }
  return partners;
}

export function buildCandidatePool(
  config: QuizConfig,
  masteredSet: Set<string>,
  mistakes: Record<string, MistakeRecord>
): CandidateItem[] {
  const scripts: KanaScript[] =
    config.scriptFilter === 'mixed'
      ? ['hiragana', 'katakana']
      : [config.scriptFilter];

  let candidates: CandidateItem[] = [];

  if (config.scopeMode === 'confusable') {
    for (const pair of KANA_LIST) {
      for (const script of scripts) {
        const key = getKanaKey(script, pair.id);
        if (CONFUSABLE_KEY_SET.has(key)) {
          candidates.push({ pair, script, key });
        }
      }
    }
  } else if (config.scopeMode === 'mistakes-unmastered') {
    const mistakeItems: CandidateItem[] = [];
    const unmasteredItems: CandidateItem[] = [];

    for (const pair of KANA_LIST) {
      for (const script of scripts) {
        const key = getKanaKey(script, pair.id);
        if (mistakes[key]) {
          mistakeItems.push({ pair, script, key });
        } else if (!masteredSet.has(key)) {
          unmasteredItems.push({ pair, script, key });
        }
      }
    }
    candidates = [...mistakeItems, ...unmasteredItems];
  } else {
    const rowSet = new Set(config.selectedRows);
    for (const pair of KANA_LIST) {
      if (!rowSet.has(pair.row)) continue;
      for (const script of scripts) {
        candidates.push({ pair, script, key: getKanaKey(script, pair.id) });
      }
    }
  }

  return candidates;
}

function pickDistractorPairs(
  target: CandidateItem,
  allPool: KanaPair[],
  count: number
): KanaPair[] {
  const chosen: KanaPair[] = [];
  const usedIds = new Set<string>([target.pair.id]);

  const confusablePartners = shuffle(getConfusablePartnerChars(target.key, target.script));
  for (const p of confusablePartners) {
    if (chosen.length >= count) break;
    if (!usedIds.has(p.id)) {
      usedIds.add(p.id);
      chosen.push(p);
    }
  }

  const fallbackPool = shuffle([...allPool, ...KANA_LIST]);
  for (const p of fallbackPool) {
    if (chosen.length >= count) break;
    if (!usedIds.has(p.id) && p.romaji !== target.pair.romaji) {
      usedIds.add(p.id);
      chosen.push(p);
    }
  }

  return chosen;
}

export function generateQuizQuestions(
  config: QuizConfig,
  masteredSet: Set<string>,
  mistakes: Record<string, MistakeRecord>,
  allowAudio: boolean
): QuizQuestion[] {
  const candidates = buildCandidatePool(config, masteredSet, mistakes);
  if (candidates.length === 0) return [];

  const availableTypes = config.enabledTypes.filter((t) =>
    t === 'audio-to-kana' ? allowAudio : true
  );
  const activeTypes: QuizQuestionType[] =
    availableTypes.length > 0 ? availableTypes : ['kana-to-romaji', 'romaji-to-kana'];

  const questions: QuizQuestion[] = [];
  const shuffledCandidates = shuffle(candidates);
  const allPairs = Array.from(new Set(candidates.map((c) => c.pair)));

  const matchingTravelTemplates = shuffle(
    TRAVEL_CONTEXT_BANK.filter((tpl) => {
      if (config.scriptFilter === 'mixed') return true;
      return tpl.targetScript === config.scriptFilter;
    })
  );
  let travelIdx = 0;

  for (let i = 0; i < config.questionCount; i++) {
    const qType = activeTypes[i % activeTypes.length];

    if (qType === 'travel-context' && travelIdx < matchingTravelTemplates.length) {
      const tpl = matchingTravelTemplates[travelIdx++];
      const pair = KANA_BY_ID[tpl.targetPairId];
      if (pair) {
        const targetChar = getCharFromPair(pair, tpl.targetScript);
        const options: QuizOption[] = shuffle([
          { id: 'correct', label: tpl.correctOption, isCorrect: true },
          ...tpl.distractors.map((d, idx) => ({
            id: `d-${idx}`,
            label: d,
            isCorrect: false,
          })),
        ]);
        questions.push({
          id: `q-${i}-${tpl.id}`,
          type: 'travel-context',
          promptTitle: '旅遊單字與易混淆辨識',
          promptMain: tpl.promptMain,
          promptSub: tpl.promptSub,
          audioText: pair.travelWord.word,
          targetChar,
          targetKey: getKanaKey(tpl.targetScript, pair.id),
          targetHex: getHexFromPair(pair, tpl.targetScript),
          targetRomaji: pair.romaji,
          explanation: tpl.explanation,
          options,
        });
        continue;
      }
    }

    const candidate = shuffledCandidates[i % shuffledCandidates.length];
    const targetChar = getCharFromPair(candidate.pair, candidate.script);
    const targetHex = getHexFromPair(candidate.pair, candidate.script);
    const mnemonic = getMnemonicFromPair(candidate.pair, candidate.script);
    const distractors = pickDistractorPairs(candidate, allPairs, 3);
    const effectiveType: QuizQuestionType =
      qType === 'travel-context' ? 'kana-to-romaji' : qType;

    if (effectiveType === 'type-romaji') {
      const accepted = getAcceptedRomajiList(candidate.pair);
      questions.push({
        id: `q-${i}-type-${candidate.key}`,
        type: 'type-romaji',
        promptTitle: '輸入羅馬拼音',
        promptMain: targetChar,
        promptSub: `${candidate.script === 'hiragana' ? '平假名' : '片假名'}・直接輸入拼音（打啱即自動過關）`,
        audioText: targetChar,
        targetChar,
        targetKey: candidate.key,
        targetHex,
        targetRomaji: candidate.pair.romaji,
        acceptedRomaji: accepted,
        explanation: `${targetChar}（${candidate.pair.romaji}）：${mnemonic}`,
        options: [],
      });
    } else if (effectiveType === 'kana-to-romaji') {
      const options: QuizOption[] = shuffle([
        {
          id: candidate.pair.id,
          label: candidate.pair.romaji,
          isCorrect: true,
        },
        ...distractors.map((d) => ({
          id: d.id,
          label: d.romaji,
          isCorrect: false,
        })),
      ]);
      questions.push({
        id: `q-${i}-k2r-${candidate.key}`,
        type: 'kana-to-romaji',
        promptTitle: '看假名選羅馬拼音',
        promptMain: targetChar,
        promptSub: `${candidate.script === 'hiragana' ? '平假名' : '片假名'}・${candidate.pair.rowLabel}`,
        audioText: targetChar,
        targetChar,
        targetKey: candidate.key,
        targetHex,
        targetRomaji: candidate.pair.romaji,
        explanation: `${targetChar}（${candidate.pair.romaji}）：${mnemonic}`,
        options,
      });
    } else if (effectiveType === 'romaji-to-kana') {
      const options: QuizOption[] = shuffle([
        {
          id: candidate.pair.id,
          label: targetChar,
          isCorrect: true,
        },
        ...distractors.map((d) => ({
          id: d.id,
          label: getCharFromPair(d, candidate.script),
          isCorrect: false,
        })),
      ]);
      questions.push({
        id: `q-${i}-r2k-${candidate.key}`,
        type: 'romaji-to-kana',
        promptTitle: '看羅馬拼音選假名',
        promptMain: candidate.pair.romaji,
        promptSub: `請選出對應的${candidate.script === 'hiragana' ? '平假名' : '片假名'}`,
        audioText: targetChar,
        targetChar,
        targetKey: candidate.key,
        targetHex,
        targetRomaji: candidate.pair.romaji,
        explanation: `${candidate.pair.romaji} 對應 ${targetChar}：${mnemonic}`,
        options,
      });
    } else {
      const options: QuizOption[] = shuffle([
        {
          id: candidate.pair.id,
          label: targetChar,
          isCorrect: true,
        },
        ...distractors.map((d) => ({
          id: d.id,
          label: getCharFromPair(d, candidate.script),
          isCorrect: false,
        })),
      ]);
      questions.push({
        id: `q-${i}-a2k-${candidate.key}`,
        type: 'audio-to-kana',
        promptTitle: '聽音辨字',
        promptMain: '聆聽發音並選出正確假名',
        promptSub: `目標類型：${candidate.script === 'hiragana' ? '平假名' : '片假名'}`,
        audioText: targetChar,
        targetChar,
        targetKey: candidate.key,
        targetHex,
        targetRomaji: candidate.pair.romaji,
        explanation: `正確答案係 ${targetChar}（${candidate.pair.romaji}）：${mnemonic}`,
        options,
      });
    }
  }

  return questions;
}

/**
 * 產生「配對消消樂」回合（每回合 5 組不重複羅馬拼音的假名與讀音）
 */
export function generateMatchingRounds(
  config: QuizConfig,
  masteredSet: Set<string>,
  mistakes: Record<string, MistakeRecord>
): MatchingPairItem[][] {
  let pool = buildCandidatePool(config, masteredSet, mistakes);
  if (pool.length < 5) {
    pool = KANA_LIST.map((pair) => ({
      pair,
      script: config.scriptFilter === 'katakana' ? 'katakana' : 'hiragana',
      key: getKanaKey(
        config.scriptFilter === 'katakana' ? 'katakana' : 'hiragana',
        pair.id
      ),
    }));
  }

  const roundCount = config.questionCount === 5 ? 1 : config.questionCount === 10 ? 2 : 4;
  const rounds: MatchingPairItem[][] = [];

  for (let r = 0; r < roundCount; r++) {
    const shuffled = shuffle(pool);
    const chosen: MatchingPairItem[] = [];
    const usedRomaji = new Set<string>();
    for (const c of shuffled) {
      if (chosen.length >= 5) break;
      const cleanRomaji = c.pair.romaji.split(' ')[0];
      if (usedRomaji.has(cleanRomaji)) continue;
      usedRomaji.add(cleanRomaji);
      chosen.push({
        key: c.key,
        char: getCharFromPair(c.pair, c.script),
        romaji: c.pair.romaji,
        script: c.script,
        pairId: c.pair.id,
      });
    }
    if (chosen.length >= 4) {
      rounds.push(chosen);
    }
  }

  return rounds;
}

/**
 * 產生「手寫默寫挑戰」題目清單
 */
export function generateHandwritingQuiz(
  config: QuizConfig,
  masteredSet: Set<string>,
  mistakes: Record<string, MistakeRecord>
): HandwritingQuizItem[] {
  let pool = buildCandidatePool(config, masteredSet, mistakes);
  if (pool.length === 0) {
    pool = KANA_LIST.slice(0, 10).map((pair) => ({
      pair,
      script: 'hiragana',
      key: getKanaKey('hiragana', pair.id),
    }));
  }

  const count = Math.min(config.questionCount, 10);
  const shuffled = shuffle(pool);
  const items: HandwritingQuizItem[] = [];

  for (let i = 0; i < count; i++) {
    const c = shuffled[i % shuffled.length];
    items.push({
      id: `hw-${i}-${c.key}`,
      key: c.key,
      pairId: c.pair.id,
      script: c.script,
      char: getCharFromPair(c.pair, c.script),
      hex: getHexFromPair(c.pair, c.script),
      romaji: c.pair.romaji,
      rowLabel: c.pair.rowLabel,
      mnemonic: getMnemonicFromPair(c.pair, c.script),
      travelWord: c.pair.travelWord,
    });
  }

  return items;
}
