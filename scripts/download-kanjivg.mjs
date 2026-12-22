import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public/kanjivg');

const HIRAGANA = [
  'あ','い','う','え','お',
  'か','き','く','け','こ',
  'さ','し','す','せ','そ',
  'た','ち','つ','て','と',
  'な','に','ぬ','ね','の',
  'は','ひ','ふ','へ','ほ',
  'ま','み','む','め','も',
  'や','ゆ','よ',
  'ら','り','る','れ','ろ',
  'わ','を','ん',
];

const KATAKANA = [
  'ア','イ','ウ','エ','オ',
  'カ','キ','ク','ケ','コ',
  'サ','シ','ス','セ','ソ',
  'タ','チ','ツ','テ','ト',
  'ナ','ニ','ヌ','ネ','ノ',
  'ハ','ヒ','フ','ヘ','ホ',
  'マ','ミ','ム','メ','モ',
  'ヤ','ユ','ヨ',
  'ラ','リ','ル','レ','ロ',
  'ワ','ヲ','ン',
];

const ALL_KANA = [...HIRAGANA, ...KATAKANA];
const MIRRORS = [
  (hex) => `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`,
  (hex) => `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex}.svg`,
];

function toHex5(char) {
  return char.codePointAt(0).toString(16).toLowerCase().padStart(5, '0');
}

async function fetchOne(char) {
  const hex = toHex5(char);
  const dest = path.join(outDir, `${hex}.svg`);

  try {
    const existing = await fs.readFile(dest, 'utf8');
    if (existing.includes('<svg') && existing.includes('<path')) {
      return { char, hex, status: 'cached' };
    }
  } catch {
    // not downloaded yet
  }

  for (const makeUrl of MIRRORS) {
    const url = makeUrl(hex);
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) continue;
      const text = await res.text();
      if (text.includes('<svg') && text.includes('<path')) {
        await fs.writeFile(dest, text, 'utf8');
        return { char, hex, status: 'downloaded' };
      }
    } catch {
      // try next mirror
    }
  }
  return { char, hex, status: 'failed' };
}

async function main() {
  await fs.mkdir(outDir, { recursive: true });
  console.log(`開始下載 ${ALL_KANA.length} 個假名的 KanjiVG 筆順 SVG 至 ${outDir}...`);

  const batchSize = 8;
  const results = [];
  for (let i = 0; i < ALL_KANA.length; i += batchSize) {
    const batch = ALL_KANA.slice(i, i + batchSize);
    const batchRes = await Promise.all(batch.map(fetchOne));
    results.push(...batchRes);
  }

  const downloaded = results.filter((r) => r.status === 'downloaded').length;
  const cached = results.filter((r) => r.status === 'cached').length;
  const failed = results.filter((r) => r.status === 'failed');

  console.log(`完成：新下載 ${downloaded} 個，已存在 ${cached} 個，失敗 ${failed.length} 個。`);
  if (failed.length > 0) {
    console.warn('以下假名未能取得 SVG（應用程式會自動使用備援描紅模式）：');
    console.warn(failed.map((f) => `${f.char}(${f.hex})`).join(', '));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
