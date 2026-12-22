/**
 * 將靜態資源相對路徑安全地與 `import.meta.env.BASE_URL` 拼接，
 * 自動移除傳入路徑開頭多餘的 `/`，避免產生雙斜線 `//` 或子路徑 404。
 *
 * 例：withBase('kanjivg/03042.svg')
 * - base 為 '/' 時 -> '/kanjivg/03042.svg'
 * - base 為 '/gojuon-test/' 時 -> '/gojuon-test/kanjivg/03042.svg'
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}
