import type { ConfusableGroup } from '../types';

export const CONFUSABLE_GROUPS: ConfusableGroup[] = [
  {
    id: 'shi-tsu',
    title: 'シ / ツ',
    script: 'katakana',
    summary: '睇兩點排列同最後一筆方向：シ 似三點水由下向上挑，ツ 似雨點由上向下撇。',
    members: [
      {
        char: 'シ',
        pairId: 'shi',
        script: 'katakana',
        romaji: 'shi',
        tip: '兩點偏橫排（上下對齊左邊），同平假名「し」尾筆一樣向上挑。',
        strokeDirection: '第 3 筆：左下 → 右上挑',
      },
      {
        char: 'ツ',
        pairId: 'tsu',
        script: 'katakana',
        romaji: 'tsu',
        tip: '兩點企直並排（左右對齊頂部），尾筆由高處撇落嚟。',
        strokeDirection: '第 3 筆：右上 → 左下撇',
      },
    ],
  },
  {
    id: 'so-n',
    title: 'ソ / ン',
    script: 'katakana',
    summary: '同「ツ／シ」一樣規律：ソ 由上向下撇，ン 由下向上挑。',
    members: [
      {
        char: 'ソ',
        pairId: 'so',
        script: 'katakana',
        romaji: 'so',
        tip: '第一點企得較直，第二筆由右上向下撇落左下。',
        strokeDirection: '第 2 筆：右上 → 左下撇',
      },
      {
        char: 'ン',
        pairId: 'n',
        script: 'katakana',
        romaji: 'n',
        tip: '第一點偏橫扁，第二筆由左下向上挑起（記住「兩點水」）。',
        strokeDirection: '第 2 筆：左下 → 右上挑',
      },
    ],
  },
  {
    id: 'ku-ke',
    title: 'ク / ケ',
    script: 'katakana',
    summary: 'ケ 中間橫線向右延伸得更長，仲多咗一筆從橫線撇出嚟。',
    members: [
      {
        char: 'ク',
        pairId: 'ku',
        script: 'katakana',
        romaji: 'ku',
        tip: '得兩筆，似冇咗底橫嘅「久」字上半部，線條向內收。',
        strokeDirection: '共 2 筆：短撇 → 橫撇',
      },
      {
        char: 'ケ',
        pairId: 'ke',
        script: 'katakana',
        romaji: 'ke',
        tip: '共三筆，似「竹」字左邊，橫線較直、第 3 筆由中間撇落。',
        strokeDirection: '共 3 筆：撇 → 橫 → 中間長撇',
      },
    ],
  },
  {
    id: 'a-ma',
    title: 'ア / マ',
    script: 'katakana',
    summary: '上半部都係橫折撇，關鍵睇第 2 筆係「向下微彎豎撇」定「右下斜點」。',
    members: [
      {
        char: 'ア',
        pairId: 'a',
        script: 'katakana',
        romaji: 'a',
        tip: '第 2 筆從中間落筆向左下微撇，似「阿」字左耳旁。',
        strokeDirection: '第 2 筆：中上 → 左下微彎撇',
      },
      {
        char: 'マ',
        pairId: 'ma',
        script: 'katakana',
        romaji: 'ma',
        tip: '第 1 筆撇得更長，第 2 筆係一條向右下嘅斜短點。',
        strokeDirection: '第 2 筆：中間 → 右下短斜點',
      },
    ],
  },
  {
    id: 'wa-u-fu',
    title: 'ワ / ウ / フ',
    script: 'katakana',
    summary: '由簡到繁數筆畫：フ（1 筆）→ ワ（2 筆加左豎）→ ウ（3 筆再加頭頂短豎）。',
    members: [
      {
        char: 'フ',
        pairId: 'fu',
        script: 'katakana',
        romaji: 'fu',
        tip: '只有一筆橫撇，完全冇左邊豎筆。',
        strokeDirection: '共 1 筆：橫折撇',
      },
      {
        char: 'ワ',
        pairId: 'wa',
        script: 'katakana',
        romaji: 'wa',
        tip: '左邊多一短豎，頭頂平平滑滑冇豎筆。',
        strokeDirection: '共 2 筆：左豎 → 橫撇',
      },
      {
        char: 'ウ',
        pairId: 'u',
        script: 'katakana',
        romaji: 'u',
        tip: '頭頂多咗一筆短豎（似「宇」字寶蓋頭）。',
        strokeDirection: '共 3 筆：頂豎 → 左豎 → 橫撇',
      },
    ],
  },
  {
    id: 'wa-ne-re',
    title: 'わ / ね / れ',
    script: 'hiragana',
    summary: '左邊都係一豎穿 Z 字，只睇右下角收尾形狀：圓肚（わ）、打圈（ね）、外挑（れ）。',
    members: [
      {
        char: 'わ',
        pairId: 'wa',
        script: 'hiragana',
        romaji: 'wa',
        tip: '右邊畫出圓潤大弧肚，尾筆自然向內收。',
        strokeDirection: '收尾：向內圓弧收筆',
      },
      {
        char: 'ね',
        pairId: 'ne',
        script: 'hiragana',
        romaji: 'ne',
        tip: '尾端打一個細圈結（記住「貓 neko 捲起條尾」）。',
        strokeDirection: '收尾：向下折再打細圈',
      },
      {
        char: 'れ',
        pairId: 're',
        script: 'hiragana',
        romaji: 're',
        tip: '尾筆唔打圈，直接向右外方優雅翹起。',
        strokeDirection: '收尾：向右上方輕挑',
      },
    ],
  },
  {
    id: 'ru-ro',
    title: 'る / ろ',
    script: 'hiragana',
    summary: '兩字都似數字 3，一筆過寫完，最大分別係底部有冇打圈。',
    members: [
      {
        char: 'る',
        pairId: 'ru',
        script: 'hiragana',
        romaji: 'ru',
        tip: '底部「有圈」（記住 ru = loop 打咗個圈）。',
        strokeDirection: '尾段：繞圓收成細圈',
      },
      {
        char: 'ろ',
        pairId: 'ro',
        script: 'hiragana',
        romaji: 'ro',
        tip: '底部「冇圈」，乾淨收尾似空手道個「3」字。',
        strokeDirection: '尾段：向左下方自然收筆',
      },
    ],
  },
  {
    id: 'nu-me',
    title: 'ぬ / め',
    script: 'hiragana',
    summary: '同「る／ろ」相似，兩者都係交叉兩筆，分別在於尾筆有冇打結。',
    members: [
      {
        char: 'ぬ',
        pairId: 'nu',
        script: 'hiragana',
        romaji: 'nu',
        tip: '第 2 筆畫完大圈後，喺右下角再「打一個細結」。',
        strokeDirection: '第 2 筆尾段：右下角打結',
      },
      {
        char: 'め',
        pairId: 'me',
        script: 'hiragana',
        romaji: 'me',
        tip: '第 2 筆繞大圈後直接收尾，乾脆俐落冇打結。',
        strokeDirection: '第 2 筆尾段：直接弧線收尾',
      },
    ],
  },
  {
    id: 'ha-ho',
    title: 'は / ほ',
    script: 'hiragana',
    summary: '「ほ」右邊係兩條橫線，而且豎筆頂部唔會穿出第一橫。',
    members: [
      {
        char: 'は',
        pairId: 'ha',
        script: 'hiragana',
        romaji: 'ha',
        tip: '右邊只有一橫，豎筆會由橫線上方落筆穿落去。',
        strokeDirection: '共 3 筆：左豎 → 一橫 → 豎打結',
      },
      {
        char: 'ほ',
        pairId: 'ho',
        script: 'hiragana',
        romaji: 'ho',
        tip: '右邊有兩橫（似戴咗頂帽），豎筆從第一橫起筆唔穿頂。',
        strokeDirection: '共 4 筆：左豎 → 兩橫 → 豎打結',
      },
    ],
  },
];

// Set of `${script}:${pairId}` keys for fast highlight lookup
export const CONFUSABLE_KEY_SET = new Set<string>(
  CONFUSABLE_GROUPS.flatMap((group) =>
    group.members.map((m) => `${m.script}:${m.pairId}`)
  )
);

export function getConfusableGroupsForKey(key: string): ConfusableGroup[] {
  return CONFUSABLE_GROUPS.filter((group) =>
    group.members.some((m) => `${m.script}:${m.pairId}` === key)
  );
}
