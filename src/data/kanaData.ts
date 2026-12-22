import type { GojuonRowKey, KanaPair, VowelColIndex } from '../types';

export const VOWEL_COLUMNS = [
  { col: 0 as VowelColIndex, label: 'あ列', romaji: 'a' },
  { col: 1 as VowelColIndex, label: 'い列', romaji: 'i' },
  { col: 2 as VowelColIndex, label: 'う列', romaji: 'u' },
  { col: 3 as VowelColIndex, label: 'え列', romaji: 'e' },
  { col: 4 as VowelColIndex, label: 'お列', romaji: 'o' },
];

export const GOJUON_ROWS: { key: GojuonRowKey; label: string; shortLabel: string }[] = [
  { key: 'a', label: 'あ行', shortLabel: 'あ' },
  { key: 'ka', label: 'か行', shortLabel: 'か' },
  { key: 'sa', label: 'さ行', shortLabel: 'さ' },
  { key: 'ta', label: 'た行', shortLabel: 'た' },
  { key: 'na', label: 'な行', shortLabel: 'な' },
  { key: 'ha', label: 'は行', shortLabel: 'は' },
  { key: 'ma', label: 'ま行', shortLabel: 'ま' },
  { key: 'ya', label: 'や行', shortLabel: 'や' },
  { key: 'ra', label: 'ら行', shortLabel: 'ら' },
  { key: 'wa', label: 'わ行', shortLabel: 'わ' },
  { key: 'n', label: 'ん行', shortLabel: 'ん' },
];

export function toKanjiVGHex(char: string): string {
  const cp = char.codePointAt(0);
  if (!cp) return '00000';
  return cp.toString(16).toLowerCase().padStart(5, '0');
}

interface RawKanaDef {
  id: string;
  row: GojuonRowKey;
  rowLabel: string;
  col: VowelColIndex;
  romaji: string;
  hiragana: string;
  katakana: string;
  hiraganaMnemonic: string;
  katakanaMnemonic: string;
  travelWord: {
    word: string;
    reading: string;
    romaji: string;
    meaning: string;
  };
}

const RAW_KANA: RawKanaDef[] = [
  // あ行
  {
    id: 'a', row: 'a', rowLabel: 'あ行', col: 0, romaji: 'a', hiragana: 'あ', katakana: 'ア',
    hiraganaMnemonic: '字源「安」，似一個戴帽坐低休息嘅「安」字，唸 a。',
    katakanaMnemonic: '字源「阿」嘅左耳旁，起筆橫折再撇落，唸 a。',
    travelWord: { word: 'アイス', reading: 'あいす', romaji: 'aisu', meaning: '雪糕／凍飲' },
  },
  {
    id: 'i', row: 'a', rowLabel: 'あ行', col: 1, romaji: 'i', hiragana: 'い', katakana: 'イ',
    hiraganaMnemonic: '字源「以」，左右兩筆輕輕相對，左長帶勾右短，唸 i。',
    katakanaMnemonic: '字源「伊」嘅企人邊「亻」，簡單俐落，唸 i。',
    travelWord: { word: 'いくら', reading: 'いくら', romaji: 'ikura', meaning: '幾多錢／三文魚籽' },
  },
  {
    id: 'u', row: 'a', rowLabel: 'あ行', col: 2, romaji: 'u', hiragana: 'う', katakana: 'ウ',
    hiraganaMnemonic: '字源「宇」，一點喺頂、下面似耳朵彎落嚟，唸 u。',
    katakanaMnemonic: '字源「宇」嘅寶蓋頭，頂部多一豎同橫折，唸 u。',
    travelWord: { word: 'うどん', reading: 'うどん', romaji: 'udon', meaning: '烏冬' },
  },
  {
    id: 'e', row: 'a', rowLabel: 'あ行', col: 3, romaji: 'e', hiragana: 'え', katakana: 'エ',
    hiraganaMnemonic: '字源「衣」，似「元」字一筆連寫落去，唸 e。',
    katakanaMnemonic: '字源「江」右邊嘅「工」字，工整企理，唸 e。',
    travelWord: { word: 'えき', reading: 'えき', romaji: 'eki', meaning: '車站' },
  },
  {
    id: 'o', row: 'a', rowLabel: 'あ行', col: 4, romaji: 'o', hiragana: 'お', katakana: 'オ',
    hiraganaMnemonic: '字源「於」，似「あ」但右上角多一點，尾筆畫大圈，唸 o。',
    katakanaMnemonic: '字源「於」，似個「才」字，橫豎撇三筆，唸 o。',
    travelWord: { word: 'おみやげ', reading: 'おみやげ', romaji: 'omiyage', meaning: '手信' },
  },

  // か行
  {
    id: 'ka', row: 'ka', rowLabel: 'か行', col: 0, romaji: 'ka', hiragana: 'か', katakana: 'カ',
    hiraganaMnemonic: '字源「加」，似「力」字右邊加多一點，唸 ka。',
    katakanaMnemonic: '字源「加」左邊嘅「力」字，冇點、線條直削，唸 ka。',
    travelWord: { word: 'カード', reading: 'かーど', romaji: 'kādo', meaning: '信用卡／卡' },
  },
  {
    id: 'ki', row: 'ka', rowLabel: 'か行', col: 1, romaji: 'ki', hiragana: 'き', katakana: 'キ',
    hiraganaMnemonic: '字源「幾」，兩橫一斜再加底弧，似條鎖匙（Key），唸 ki。',
    katakanaMnemonic: '兩橫一斜撇，保留咗鎖匙齒嘅形狀，唸 ki。',
    travelWord: { word: 'きっぷ', reading: 'きっぷ', romaji: 'kippu', meaning: '車飛／門票' },
  },
  {
    id: 'ku', row: 'ka', rowLabel: 'か行', col: 2, romaji: 'ku', hiragana: 'く', katakana: 'ク',
    hiraganaMnemonic: '字源「久」，似大於小於符號「＜」，一筆折返，唸 ku。',
    katakanaMnemonic: '字源「久」上半部，撇橫撇兩筆，留意唔好同「ケ」撈亂。',
    travelWord: { word: 'くうこう', reading: 'くうこう', romaji: 'kūkō', meaning: '機場' },
  },
  {
    id: 'ke', row: 'ka', rowLabel: 'か行', col: 3, romaji: 'ke', hiragana: 'け', katakana: 'ケ',
    hiraganaMnemonic: '字源「計」，左豎微彎、右邊十字落筆，唸 ke。',
    katakanaMnemonic: '字源「介」，似竹字左半邊，中間多一撇穿出嚟，唸 ke。',
    travelWord: { word: 'ケーキ', reading: 'けーき', romaji: 'kēki', meaning: '蛋糕' },
  },
  {
    id: 'ko', row: 'ka', rowLabel: 'か行', col: 4, romaji: 'ko', hiragana: 'こ', katakana: 'コ',
    hiraganaMnemonic: '字源「己」，上下兩條微微彎曲嘅橫線，唸 ko。',
    katakanaMnemonic: '字源「己」，似個開口向左嘅方括號「コ」，兩筆完成。',
    travelWord: { word: 'コーヒー', reading: 'こーひー', romaji: 'kōhī', meaning: '咖啡' },
  },

  // さ行
  {
    id: 'sa', row: 'sa', rowLabel: 'さ行', col: 0, romaji: 'sa', hiragana: 'さ', katakana: 'サ',
    hiraganaMnemonic: '字源「左」，似「き」但只有一橫，手寫體底部常斷開。',
    katakanaMnemonic: '字源「散」嘅草花頭「艹」，右豎向左微撇，唸 sa。',
    travelWord: { word: 'さしみ', reading: 'さしみ', romaji: 'sashimi', meaning: '刺身' },
  },
  {
    id: 'shi', row: 'sa', rowLabel: 'さ行', col: 1, romaji: 'shi', hiragana: 'し', katakana: 'シ',
    hiraganaMnemonic: '字源「之」，似魚鉤或英文字母 J 反轉，一筆向上勾。',
    katakanaMnemonic: '似三點水，兩點橫排、最後一筆由左下「向上挑」，唸 shi。',
    travelWord: { word: 'しんじゅく', reading: 'しんじゅく', romaji: 'shinjuku', meaning: '新宿' },
  },
  {
    id: 'su', row: 'sa', rowLabel: 'さ行', col: 2, romaji: 'su', hiragana: 'す', katakana: 'ス',
    hiraganaMnemonic: '字源「寸」，橫之後豎落嚟打個細圈再向左撇，唸 su。',
    katakanaMnemonic: '字源「須」，橫撇加一點支撐，似個人跑緊步，唸 su。',
    travelWord: { word: 'すし', reading: 'すし', romaji: 'sushi', meaning: '壽司' },
  },
  {
    id: 'se', row: 'sa', rowLabel: 'さ行', col: 3, romaji: 'se', hiragana: 'せ', katakana: 'セ',
    hiraganaMnemonic: '字源「世」，保留「世」字輪廓，三筆寫成，唸 se。',
    katakanaMnemonic: '字源「世」簡化版，一橫折勾加一豎折，兩筆俐落，唸 se。',
    travelWord: { word: 'セール', reading: 'せーる', romaji: 'sēru', meaning: '減價／大減價' },
  },
  {
    id: 'so', row: 'sa', rowLabel: 'さ行', col: 4, romaji: 'so', hiragana: 'そ', katakana: 'ソ',
    hiraganaMnemonic: '字源「曾」，頂部似 Z 字連住下面個 C 彎，一筆寫完。',
    katakanaMnemonic: '左點企直、右筆「由上向下」撇，同「ン」方向相反。',
    travelWord: { word: 'ソフトクリーム', reading: 'そふとくりーむ', romaji: 'sofutokurīmu', meaning: '軟雪糕' },
  },

  // た行
  {
    id: 'ta', row: 'ta', rowLabel: 'た行', col: 0, romaji: 'ta', hiragana: 'た', katakana: 'タ',
    hiraganaMnemonic: '字源「太」，左邊似「十」、右邊似個「こ」，唸 ta。',
    katakanaMnemonic: '字源「多」嘅一半「夕」，撇橫撇再加中間一點，唸 ta。',
    travelWord: { word: 'タクシー', reading: 'たくしー', romaji: 'takushī', meaning: '的士' },
  },
  {
    id: 'chi', row: 'ta', rowLabel: 'た行', col: 1, romaji: 'chi', hiragana: 'ち', katakana: 'チ',
    hiraganaMnemonic: '字源「知」，外形似阿拉伯數字「5」，一橫配彎肚，唸 chi。',
    katakanaMnemonic: '字源「千」，直接似中文「千」字，尾筆向左撇，唸 chi。',
    travelWord: { word: 'ちかてつ', reading: 'ちかてつ', romaji: 'chikatetsu', meaning: '地鐵' },
  },
  {
    id: 'tsu', row: 'ta', rowLabel: 'た行', col: 2, romaji: 'tsu', hiragana: 'つ', katakana: 'ツ',
    hiraganaMnemonic: '字源「川」，一筆彎出個海浪（Tsunami）形狀，唸 tsu。',
    katakanaMnemonic: '兩點並排企直、最後一筆由右上「向下撇」，似三條河道。',
    travelWord: { word: 'つぎ', reading: 'つぎ', romaji: 'tsugi', meaning: '下一個（站）' },
  },
  {
    id: 'te', row: 'ta', rowLabel: 'た行', col: 3, romaji: 'te', hiragana: 'て', katakana: 'テ',
    hiraganaMnemonic: '字源「天」，似英文字母 T 彎落去，一筆過，唸 te。',
    katakanaMnemonic: '字源「天」，上面兩橫、下面中間一撇，似電線桿，唸 te。',
    travelWord: { word: 'てんぷら', reading: 'てんぷら', romaji: 'tenpura', meaning: '天婦羅' },
  },
  {
    id: 'to', row: 'ta', rowLabel: 'た行', col: 4, romaji: 'to', hiragana: 'と', katakana: 'ト',
    hiraganaMnemonic: '字源「止」，一短斜插住個大彎勾，似隻腳趾公（Toe），唸 to。',
    katakanaMnemonic: '字源「止」，直接似中文「卜」字，一豎加一點，唸 to。',
    travelWord: { word: 'トイレ', reading: 'といれ', romaji: 'toire', meaning: '洗手間' },
  },

  // な行
  {
    id: 'na', row: 'na', rowLabel: 'な行', col: 0, romaji: 'na', hiragana: 'な', katakana: 'ナ',
    hiraganaMnemonic: '字源「奈」，左邊十、右邊一點加打結彎筆，共四筆。',
    katakanaMnemonic: '字源「奈」開頭兩筆，似「十」字但豎筆向左彎撇，唸 na。',
    travelWord: { word: 'なまビール', reading: 'なまびーる', romaji: 'namabīru', meaning: '生啤' },
  },
  {
    id: 'ni', row: 'na', rowLabel: 'な行', col: 1, romaji: 'ni', hiragana: 'に', katakana: 'ニ',
    hiraganaMnemonic: '字源「仁」，左豎帶小勾、右邊似個「こ」，唸 ni。',
    katakanaMnemonic: '字源「二」，就係中文數字「二」，上短下長，唸 ni。',
    travelWord: { word: 'にもつ', reading: 'にもつ', romaji: 'nimotsu', meaning: '行李' },
  },
  {
    id: 'nu', row: 'na', rowLabel: 'な行', col: 2, romaji: 'nu', hiragana: 'ぬ', katakana: 'ヌ',
    hiraganaMnemonic: '字源「奴」，似「め」但尾端多打一個細圈結，唸 nu。',
    katakanaMnemonic: '字源「奴」右邊嘅「又」字，橫撇加一長點交叉，唸 nu。',
    travelWord: { word: 'ぬるい', reading: 'ぬるい', romaji: 'nurui', meaning: '暖暖地／唔夠熱' },
  },
  {
    id: 'ne', row: 'na', rowLabel: 'な行', col: 3, romaji: 'ne', hiragana: 'ね', katakana: 'ネ',
    hiraganaMnemonic: '字源「禰」，似「わ」同「れ」，尾端向內捲個細圈（似貓尾）。',
    katakanaMnemonic: '字源「禰」嘅示字旁「礻」，四筆企理，唸 ne。',
    travelWord: { word: 'ねだん', reading: 'ねだん', romaji: 'nedan', meaning: '價錢' },
  },
  {
    id: 'no', row: 'na', rowLabel: 'な行', col: 4, romaji: 'no', hiragana: 'の', katakana: 'ノ',
    hiraganaMnemonic: '字源「乃」，似「禁止（No）」標誌入面個圓圈，一筆繞成。',
    katakanaMnemonic: '字源「乃」第一筆，乾淨利落一長撇，唸 no。',
    travelWord: { word: 'のりば', reading: 'のりば', romaji: 'noriba', meaning: '乘車處／上落客區' },
  },

  // は行
  {
    id: 'ha', row: 'ha', rowLabel: 'は行', col: 0, romaji: 'ha', hiragana: 'は', katakana: 'ハ',
    hiraganaMnemonic: '字源「波」，左豎微彎、右邊一橫一豎打個結，唸 ha。',
    katakanaMnemonic: '字源「八」，似中文「八」字，左右分開，唸 ha。',
    travelWord: { word: 'はし', reading: 'はし', romaji: 'hashi', meaning: '筷子／橋' },
  },
  {
    id: 'hi', row: 'ha', rowLabel: 'は行', col: 1, romaji: 'hi', hiragana: 'ひ', katakana: 'ヒ',
    hiraganaMnemonic: '字源「比」，似笑哈哈張開嘅嘴角（Hehe），一筆寫成。',
    katakanaMnemonic: '字源「比」左半邊，橫加豎彎勾，似把小匙羹，唸 hi。',
    travelWord: { word: 'ひだり', reading: 'ひだり', romaji: 'hidari', meaning: '左邊' },
  },
  {
    id: 'fu', row: 'ha', rowLabel: 'は行', col: 2, romaji: 'fu', hiragana: 'ふ', katakana: 'フ',
    hiraganaMnemonic: '字源「不」，似富士山（Fuji）山頂加兩邊山坡，四筆。',
    katakanaMnemonic: '字源「不」起筆，一筆橫撇，簡單無多餘筆畫，唸 fu。',
    travelWord: { word: 'ふくろ', reading: 'ふくろ', romaji: 'fukuro', meaning: '膠袋／袋' },
  },
  {
    id: 'he', row: 'ha', rowLabel: 'は行', col: 3, romaji: 'he', hiragana: 'へ', katakana: 'ヘ',
    hiraganaMnemonic: '字源「部」，似一座斜斜嘅小山丘，左短右長一筆寫成。',
    katakanaMnemonic: '同平假名「へ」幾乎一模一樣，折角更尖銳清晰。',
    travelWord: { word: 'へや', reading: 'へや', romaji: 'heya', meaning: '房間' },
  },
  {
    id: 'ho', row: 'ha', rowLabel: 'は行', col: 4, romaji: 'ho', hiragana: 'ほ', katakana: 'ホ',
    hiraganaMnemonic: '字源「保」，似「は」但右邊多一橫，而且豎筆唔凸出頂橫。',
    katakanaMnemonic: '字源「保」右下角，似個「木」字但左右改為兩短點，唸 ho。',
    travelWord: { word: 'ホテル', reading: 'ほてる', romaji: 'hoteru', meaning: '酒店' },
  },

  // ま行
  {
    id: 'ma', row: 'ma', rowLabel: 'ま行', col: 0, romaji: 'ma', hiragana: 'ま', katakana: 'マ',
    hiraganaMnemonic: '字源「末」，兩橫加中間豎落嚟打結，唸 ma。',
    katakanaMnemonic: '字源「末」，橫撇加一點收尾，同「ア」不同，底係斜點。',
    travelWord: { word: 'まっちゃ', reading: 'まっちゃ', romaji: 'matcha', meaning: '抹茶' },
  },
  {
    id: 'mi', row: 'ma', rowLabel: 'ま行', col: 1, romaji: 'mi', hiragana: 'み', katakana: 'ミ',
    hiraganaMnemonic: '字源「美」，似「21」連筆寫成，最後加右邊一撇，唸 mi。',
    katakanaMnemonic: '字源「三」，三條微斜向右落嘅短橫，似三條鬚，唸 mi。',
    travelWord: { word: 'みず', reading: 'みず', romaji: 'mizu', meaning: '水' },
  },
  {
    id: 'mu', row: 'ma', rowLabel: 'ま行', col: 2, romaji: 'mu', hiragana: 'む', katakana: 'ム',
    hiraganaMnemonic: '字源「武」，橫之後落嚟打圈再向上彎，右邊多一點，唸 mu。',
    katakanaMnemonic: '字源「牟」上半部，撇折再加右下一點，唸 mu。',
    travelWord: { word: 'むりょう', reading: 'むりょう', romaji: 'muryō', meaning: '免費' },
  },
  {
    id: 'me', row: 'ma', rowLabel: 'ま行', col: 3, romaji: 'me', hiragana: 'め', katakana: 'メ',
    hiraganaMnemonic: '字源「女」，同「ぬ」好似，但尾筆「唔打結」直接收尾。',
    katakanaMnemonic: '字源「女」，似個斜放嘅交叉「メ」，長撇配短點，唸 me。',
    travelWord: { word: 'メニュー', reading: 'めにゅー', romaji: 'menyū', meaning: '餐牌／菜單' },
  },
  {
    id: 'mo', row: 'ma', rowLabel: 'ま行', col: 4, romaji: 'mo', hiragana: 'も', katakana: 'モ',
    hiraganaMnemonic: '字源「毛」，似魚鉤穿過兩橫，先寫彎鉤再寫兩橫，唸 mo。',
    katakanaMnemonic: '字源「毛」簡化版，先寫兩橫，再寫中間豎彎折，唸 mo。',
    travelWord: { word: 'もういちど', reading: 'もういちど', romaji: 'mō ichido', meaning: '再嚟一次' },
  },

  // や行
  {
    id: 'ya', row: 'ya', rowLabel: 'や行', col: 0, romaji: 'ya', hiragana: 'や', katakana: 'ヤ',
    hiraganaMnemonic: '字源「也」，保留草書「也」字，一彎加一點再加長斜豎。',
    katakanaMnemonic: '字源「也」，兩筆俐落寫成，先橫折再長斜豎，唸 ya。',
    travelWord: { word: 'やきにく', reading: 'やきにく', romaji: 'yakiniku', meaning: '燒肉' },
  },
  {
    id: 'yu', row: 'ya', rowLabel: 'や行', col: 2, romaji: 'yu', hiragana: 'ゆ', katakana: 'ユ',
    hiraganaMnemonic: '字源「由」，似一條游緊水嘅小魚，兩筆完成，唸 yu。',
    katakanaMnemonic: '字源「由」，似個向右開嘅「ユ」字，下橫凸出嚟，唸 yu。',
    travelWord: { word: 'ゆかた', reading: 'ゆかた', romaji: 'yukata', meaning: '浴衣' },
  },
  {
    id: 'yo', row: 'ya', rowLabel: 'や行', col: 4, romaji: 'yo', hiragana: 'よ', katakana: 'ヨ',
    hiraganaMnemonic: '字源「與」，先寫短橫再寫豎落嚟打圈，兩筆搞掂，唸 yo。',
    katakanaMnemonic: '字源「與」，似英文字母 E 反轉方向，開口向左，唸 yo。',
    travelWord: { word: 'よやく', reading: 'よやく', romaji: 'yoyaku', meaning: '預約／訂位' },
  },

  // ら行
  {
    id: 'ra', row: 'ra', rowLabel: 'ら行', col: 0, romaji: 'ra', hiragana: 'ら', katakana: 'ラ',
    hiraganaMnemonic: '字源「良」，似個圓潤嘅數字「5」或者坐低嘅白兔，唸 ra。',
    katakanaMnemonic: '字源「良」，一短橫加下面「フ」字形，兩筆，唸 ra。',
    travelWord: { word: 'ラーメン', reading: 'らーめん', romaji: 'rāmen', meaning: '拉麵' },
  },
  {
    id: 'ri', row: 'ra', rowLabel: 'ら行', col: 1, romaji: 'ri', hiragana: 'り', katakana: 'リ',
    hiraganaMnemonic: '字源「利」嘅企刀旁，左短帶勾、右長微向左彎，唸 ri。',
    katakanaMnemonic: '字源「利」嘅企刀旁「刂」，線條更筆直俐落，唸 ri。',
    travelWord: { word: 'りょうがえ', reading: 'りょうがえ', romaji: 'ryōgae', meaning: '兌換貨幣／唱錢' },
  },
  {
    id: 'ru', row: 'ra', rowLabel: 'ら行', col: 2, romaji: 'ru', hiragana: 'る', katakana: 'ル',
    hiraganaMnemonic: '字源「留」，似數字「3」但底部「多捲一個細圈」，唸 ru。',
    katakanaMnemonic: '字源「流」右下兩筆，左撇右豎勾，似「兒」字底，唸 ru。',
    travelWord: { word: 'ルームキー', reading: 'るーむきー', romaji: 'rūmukī', meaning: '房卡／門匙' },
  },
  {
    id: 're', row: 'ra', rowLabel: 'ら行', col: 3, romaji: 're', hiragana: 'れ', katakana: 'レ',
    hiraganaMnemonic: '字源「禮」，似「わ」同「ね」，尾筆向「右外方」輕輕挑起。',
    katakanaMnemonic: '字源「禮」最後一筆，一筆豎挑，似個剔號，唸 re。',
    travelWord: { word: 'レシート', reading: 'れしーと', romaji: 'reshīto', meaning: '收據／單據' },
  },
  {
    id: 'ro', row: 'ra', rowLabel: 'ら行', col: 4, romaji: 'ro', hiragana: 'ろ', katakana: 'ロ',
    hiraganaMnemonic: '字源「呂」，似「る」但尾端「冇圈」直接收尾，似數字 3。',
    katakanaMnemonic: '字源「呂」嘅一個「口」字，四四方方三筆寫成，唸 ro。',
    travelWord: { word: 'ロッカー', reading: 'ろっかー', romaji: 'rokkā', meaning: '儲物櫃' },
  },

  // わ行 + ん行
  {
    id: 'wa', row: 'wa', rowLabel: 'わ行', col: 0, romaji: 'wa', hiragana: 'わ', katakana: 'ワ',
    hiraganaMnemonic: '字源「和」，似「ね」「れ」，但右邊圓潤大彎向內收。',
    katakanaMnemonic: '字源「和」，似「ウ」但「頂部冇嗰一豎」，兩筆完成。',
    travelWord: { word: 'わさび', reading: 'わさび', romaji: 'wasabi', meaning: '芥末／山葵' },
  },
  {
    id: 'wo', row: 'wa', rowLabel: 'わ行', col: 4, romaji: 'o (wo)', hiragana: 'を', katakana: 'ヲ',
    hiraganaMnemonic: '字源「遠」，現代多作助詞讀「o」，共三筆，像人跨欄。',
    katakanaMnemonic: '字源「乎」，兩橫加一長撇，現今多出現於漫畫或標誌。',
    travelWord: { word: 'これをください', reading: 'これをください', romaji: 'kore o kudasai', meaning: '唔該要呢個' },
  },
  {
    id: 'n', row: 'n', rowLabel: 'ん行', col: 0, romaji: 'n', hiragana: 'ん', katakana: 'ン',
    hiraganaMnemonic: '字源「无」，直接似手寫英文字母「n」，一筆完成，唸鼻音 n。',
    katakanaMnemonic: '似兩點水，一點斜下、最後一筆由左下「向上挑」，同「ソ」相反。',
    travelWord: { word: 'コンビニ', reading: 'こんびに', romaji: 'konbini', meaning: '便利店' },
  },
];

export const KANA_LIST: KanaPair[] = RAW_KANA.map((item) => ({
  ...item,
  hiraganaHex: toKanjiVGHex(item.hiragana),
  katakanaHex: toKanjiVGHex(item.katakana),
}));

export const KANA_BY_ID: Record<string, KanaPair> = Object.fromEntries(
  KANA_LIST.map((item) => [item.id, item])
);

export function getKanaKey(script: 'hiragana' | 'katakana', pairId: string): string {
  return `${script}:${pairId}`;
}

export function getCharFromPair(pair: KanaPair, script: 'hiragana' | 'katakana'): string {
  return script === 'hiragana' ? pair.hiragana : pair.katakana;
}

export function getHexFromPair(pair: KanaPair, script: 'hiragana' | 'katakana'): string {
  return script === 'hiragana' ? pair.hiraganaHex : pair.katakanaHex;
}

export function getMnemonicFromPair(pair: KanaPair, script: 'hiragana' | 'katakana'): string {
  return script === 'hiragana' ? pair.hiraganaMnemonic : pair.katakanaMnemonic;
}
