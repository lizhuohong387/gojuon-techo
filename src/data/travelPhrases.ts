import type { TravelCategoryId, TravelPhrase } from '../types';

export const TRAVEL_CATEGORIES: { id: TravelCategoryId; label: string; subtitle: string }[] = [
  { id: 'dining', label: '餐廳點餐與結帳', subtitle: '睇餐牌、點軟雪糕、走冰與埋單' },
  { id: 'transport', label: '交通與問路', subtitle: '搭的士、搵巴士站與去酒店' },
  { id: 'shopping', label: '購物與便利店', subtitle: '免稅、膠袋、試衫與買手信' },
];

export const TRAVEL_PHRASES: TravelPhrase[] = [
  // 1. 餐廳點餐與結帳
  {
    id: 'dining-1',
    category: 'dining',
    chinese: '唔該，可唔可以俾份英文／中文餐牌我？',
    japanese: 'すみません、英語のメニューはありますか？',
    kanaSegments: [
      { text: 'すみません、えいごの' },
      { text: 'メニュー', isKatakana: true },
      { text: 'はありますか？' },
    ],
    romaji: 'Sumimasen, eigo no menyū wa arimasu ka?',
    katakanaBreakdown: [
      { word: 'メニュー', reading: 'メ・ニュ・ー (me-nyū)', meaning: '餐牌／菜單 (Menu)' },
    ],
    note: '想問中文餐牌可把「えいご」換成「ちゅうごくご（中國語）」。',
  },
  {
    id: 'dining-2',
    category: 'dining',
    chinese: '唔該要一個抹茶軟雪糕。',
    japanese: '抹茶ソフトクリームをひとつください。',
    kanaSegments: [
      { text: 'まっちゃ' },
      { text: 'ソフトクリーム', isKatakana: true },
      { text: 'をひとつください。' },
    ],
    romaji: 'Matcha sofutokurīmu o hitotsu kudasai.',
    katakanaBreakdown: [
      { word: 'ソフトクリーム', reading: 'ソ・フ・ト・ク・リ・ー・ム', meaning: '軟雪糕 (Soft cream)' },
    ],
    note: '留意「ソ」同「ン」以及「ク」同「ケ」嘅字形分別！',
  },
  {
    id: 'dining-3',
    category: 'dining',
    chinese: '唔該一杯凍咖啡，走冰／少冰。',
    japanese: 'アイスコーヒーをひとつ、氷なしでお願いします。',
    kanaSegments: [
      { text: 'アイスコーヒー', isKatakana: true },
      { text: 'をひとつ、こおりなしでおねがいします。' },
    ],
    romaji: 'Aisu kōhī o hitotsu, kōri nashi de onegaishimasu.',
    katakanaBreakdown: [
      { word: 'アイス', reading: 'ア・イ・ス (aisu)', meaning: '凍／冰 (Ice)' },
      { word: 'コーヒー', reading: 'コ・ー・ヒ・ー (kōhī)', meaning: '咖啡 (Coffee)' },
    ],
    note: '「こおりなし」係走冰，「こおりすくなめ」係少冰。',
  },
  {
    id: 'dining-4',
    category: 'dining',
    chinese: '唔該，有冇推介菜式？',
    japanese: 'おすすめはどれですか？',
    kanaSegments: [{ text: 'おすすめはどれですか？' }],
    romaji: 'Osusume wa dore desu ka?',
    katakanaBreakdown: [],
    note: '入到居酒屋或拉麵店唔知點咩好，講呢句最實用。',
  },
  {
    id: 'dining-5',
    category: 'dining',
    chinese: '唔該，我想埋單／結帳。',
    japanese: 'すみません、お会計をお願いします。',
    kanaSegments: [{ text: 'すみません、おかいけいをおねがいします。' }],
    romaji: 'Sumimasen, okaikei o onegaishimasu.',
    katakanaBreakdown: [],
    note: '亦可以雙手食指輕輕交叉做手勢，侍應即刻明白。',
  },
  {
    id: 'dining-6',
    category: 'dining',
    chinese: '呢度可唔可以碌卡（刷信用卡）？',
    japanese: 'クレジットカードは使えますか？',
    kanaSegments: [
      { text: 'クレジットカード', isKatakana: true },
      { text: 'はつかえますか？' },
    ],
    romaji: 'Kurejitto kādo wa tsukaemasu ka?',
    katakanaBreakdown: [
      { word: 'クレジット', reading: 'ク・レ・ジ・ッ・ト', meaning: '信用 (Credit)' },
      { word: 'カード', reading: 'カ・ー・ド (kādo)', meaning: '卡 (Card)' },
    ],
  },

  // 2. 交通與問路
  {
    id: 'transport-1',
    category: 'transport',
    chinese: '唔該，請載我去呢間酒店。',
    japanese: 'すみません、このホテルまでお願いします。',
    kanaSegments: [
      { text: 'すみません、この' },
      { text: 'ホテル', isKatakana: true },
      { text: 'までおねがいします。' },
    ],
    romaji: 'Sumimasen, kono hoteru made onegaishimasu.',
    katakanaBreakdown: [
      { word: 'ホテル', reading: 'ホ・テ・ル (hoteru)', meaning: '酒店 (Hotel)' },
    ],
    note: '搭的士時配合手機地圖或酒店地址俾司機睇最穩陣。',
  },
  {
    id: 'transport-2',
    category: 'transport',
    chinese: '請問的士站喺邊度？',
    japanese: 'タクシー乗り場はどこですか？',
    kanaSegments: [
      { text: 'タクシー', isKatakana: true },
      { text: 'のりばはどこですか？' },
    ],
    romaji: 'Takushī noriba wa doko desu ka?',
    katakanaBreakdown: [
      { word: 'タクシー', reading: 'タ・ク・シ・ー (takushī)', meaning: '的士 (Taxi)' },
    ],
    note: '留意「シ」由下向上挑，唔好同「ツ」撈亂。',
  },
  {
    id: 'transport-3',
    category: 'transport',
    chinese: '請問去機場嘅巴士站喺邊度？',
    japanese: '空港行きのバス停はどこですか？',
    kanaSegments: [
      { text: 'くうこうゆきの' },
      { text: 'バス', isKatakana: true },
      { text: 'ていはどこですか？' },
    ],
    romaji: 'Kūkō-yuki no basutei wa doko desu ka?',
    katakanaBreakdown: [
      { word: 'バス', reading: 'バ・ス (basu)', meaning: '巴士 (Bus)' },
    ],
  },
  {
    id: 'transport-4',
    category: 'transport',
    chinese: '請問呢架車去唔去新宿站？',
    japanese: 'この電車は新宿駅に行きますか？',
    kanaSegments: [{ text: 'このでんしゃはしんじゅくえきにいきますか？' }],
    romaji: 'Kono densha wa Shinjuku-eki ni ikimasu ka?',
    katakanaBreakdown: [],
    note: '可將「しんじゅくえき」換成任何你想去嘅車站名。',
  },
  {
    id: 'transport-5',
    category: 'transport',
    chinese: '我想買兩張成人車飛。',
    japanese: '大人の切符を二枚ください。',
    kanaSegments: [{ text: 'おとなのきっぷをにまいください。' }],
    romaji: 'Otona no kippu o nimai kudasai.',
    katakanaBreakdown: [],
    note: '一張係「いちまい」、兩張係「にまい」、三張係「さんまい」。',
  },
  {
    id: 'transport-6',
    category: 'transport',
    chinese: '請問儲物櫃喺邊度？',
    japanese: 'コインロッカーはどこですか？',
    kanaSegments: [
      { text: 'コインロッカー', isKatakana: true },
      { text: 'はどこですか？' },
    ],
    romaji: 'Koin rokkā wa doko desu ka?',
    katakanaBreakdown: [
      { word: 'コイン', reading: 'コ・イ・ン (koin)', meaning: '硬幣 (Coin)' },
      { word: 'ロッカー', reading: 'ロ・ッ・カ・ー (rokkā)', meaning: '儲物櫃 (Locker)' },
    ],
  },

  // 3. 購物與便利店
  {
    id: 'shopping-1',
    category: 'shopping',
    chinese: '請問附近有冇便利店？',
    japanese: 'この近くにコンビニはありますか？',
    kanaSegments: [
      { text: 'このちかくに' },
      { text: 'コンビニ', isKatakana: true },
      { text: 'はありますか？' },
    ],
    romaji: 'Kono chikaku ni konbini wa arimasu ka?',
    katakanaBreakdown: [
      { word: 'コンビニ', reading: 'コ・ン・ビ・ニ (konbini)', meaning: '便利店 (Convenience store)' },
    ],
  },
  {
    id: 'shopping-2',
    category: 'shopping',
    chinese: '唔需要膠袋，多謝。',
    japanese: 'レジ袋は大丈夫です、ありがとうございます。',
    kanaSegments: [
      { text: 'レジ', isKatakana: true },
      { text: 'ぶくろはだいじょうぶです、ありがとうございます。' },
    ],
    romaji: 'Rejibukuro wa daijōbu desu, arigatō gozaimasu.',
    katakanaBreakdown: [
      { word: 'レジ', reading: 'レ・ジ (reji)', meaning: '收銀台 (Register)' },
    ],
    note: '便利店店員常問「レジぶくろはごりようですか？」，唔要袋答「だいじょうぶです」最自然。',
  },
  {
    id: 'shopping-3',
    category: 'shopping',
    chinese: '唔該，可唔可以幫我叮熱呢個便當？',
    japanese: 'これ、温めてもらえますか？',
    kanaSegments: [{ text: 'これ、あたためてもらえますか？' }],
    romaji: 'Kore, atatamete moraemasu ka?',
    katakanaBreakdown: [],
    note: '便利店買便當或飯糰必備金句！',
  },
  {
    id: 'shopping-4',
    category: 'shopping',
    chinese: '請問呢度有冇免稅服務？',
    japanese: '免税はできますか？',
    kanaSegments: [{ text: 'めんぜいはできますか？' }],
    romaji: 'Menzei wa dekimasu ka?',
    katakanaBreakdown: [],
    note: '記得帶備護照正本（パスポート / pasupōto）。',
  },
  {
    id: 'shopping-5',
    category: 'shopping',
    chinese: '呢件可唔可以試著？有冇大一碼？',
    japanese: '試着してもいいですか？大きいサイズはありますか？',
    kanaSegments: [
      { text: 'しちゃくしてもいいですか？おおきい' },
      { text: 'サイズ', isKatakana: true },
      { text: 'はありますか？' },
    ],
    romaji: 'Shichaku shite mo ii desu ka? Ōkii saizu wa arimasu ka?',
    katakanaBreakdown: [
      { word: 'サイズ', reading: 'サ・イ・ズ (saizu)', meaning: '尺碼 (Size)' },
    ],
  },
  {
    id: 'shopping-6',
    category: 'shopping',
    chinese: '呢個幾多錢？麻煩俾張收據我。',
    japanese: 'これはいくらですか？レシートをください。',
    kanaSegments: [
      { text: 'これはいくらですか？' },
      { text: 'レシート', isKatakana: true },
      { text: 'をください。' },
    ],
    romaji: 'Kore wa ikura desu ka? Reshīto o kudasai.',
    katakanaBreakdown: [
      { word: 'レシート', reading: 'レ・シ・ー・ト (reshīto)', meaning: '收據／單據 (Receipt)' },
    ],
  },
];
