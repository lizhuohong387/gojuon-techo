# 五十音手帖（Gojuon Techo）

一款專為電腦與手機瀏覽器（iOS Safari / Android Chrome）打造的現代日系文具極簡風日語學習 **PWA（Progressive Web App）**。無需後端資料庫，支援離線開啟與跨裝置 JSON 備份。

## 主要功能

- **完整五十音總表**：46 平假名＋46 片假名（共 92 字，橫向為「行」、直向為「列」），附濁音、半濁音、拗音速查表、平／片／雙顯切換，以及「易混淆高亮」並列對比與起筆口訣。
- **KanjiVG 真實筆順動畫＋高 DPI 手寫練習板**：內建全部 92 個假名的離線 KanjiVG SVG 筆順資料（含自動描紅備援），支援播放／暫停、慢速／標準、逐筆檢視與起筆編號；HTML5 Canvas 依 `devicePixelRatio` 縮放並套用 `touch-action: none` 防誤觸捲動。
- **可自訂範圍互動綜合小測驗**：自選行別、字體、專攻易混淆或未學會／錯題本，提供 4 種題型（含旅遊單字辨識），電腦支援 `1–4` 選答、`Enter` 下一題、`Space` 重播。
- **日本旅遊實用短句音訊卡**：涵蓋餐廳點餐與結帳、交通與問路、購物與便利店三大場景，港澳自然用語、外來語片假名高亮拆解、原速（1.0x）／慢速（0.7x）語音朗讀與遮罩自測。
- **學習進度與 JSON 備份**：平／片假名掌握進度、測驗正確率、錯題本，以及一鍵下載／複製／匯入 JSON 備份檔案（採用獨立前綴 `gojuon-notebook:` 保存於 `localStorage`，同網域多專案不衝突）。

---

## 一、電腦本機啟動＋同一 Wi-Fi 手機即時預覽

> 系統需求：Node.js 18 以上（建議使用 Node.js 20+ LTS 版本）。

1. **安裝相依套件**：
   ```bash
   npm install
   ```
   *(本專案已隨附 92 個假名筆順檔於 `public/kanjivg/`；若日後需重新同步可執行 `npm run fetch:kanjivg`)*

2. **啟動開發伺服器並開放區網連線（`--host`）**：
   ```bash
   npm run dev -- --host
   ```
   或直接執行：
   ```bash
   npm run dev:host
   ```

3. **用手機在同一 Wi-Fi 下預覽**：
   - 終端機啟動後會顯示兩組網址，例如：
     ```text
     ➜  Local:   http://localhost:5173/
     ➜  Network: http://192.168.1.105:5173/
     ```
   - 確保手機與電腦連接**同一個 Wi-Fi 網絡**，在手機瀏覽器輸入 **`Network` 區網 IP 網址**即可即時測試。
   - 若 Windows 防火牆彈出存取權限提示，請勾選「私人網路」並允許存取；亦可在終端機執行 `ipconfig` 查詢「無線區域網路介面卡 Wi-Fi」的 **IPv4 位址**。

> **小貼士**：正式安裝 PWA 離線 Service Worker 須在 `localhost` 或 **HTTPS** 網址下進行；若要在手機「加入主畫面」並完整離線快取，請按以下步驟部署至 GitHub Pages 或其他免費 HTTPS 靜態託管平台。

---

## 二、部署到 GitHub Pages（自動部署與子路徑 PWA 支援）

本專案已內建 `.github/workflows/deploy.yml` 自動部署流程，並透過 `VITE_BASE_PATH` 自動適配 GitHub Pages 倉庫子路徑（如 `https://<username>.github.io/<repo-name>/`）或個人根網域倉庫（`<username>.github.io`），確保靜態資源、92 個 KanjiVG 筆順 SVG、PWA 安裝識別（`id` / `scope` / `start_url`）及離線預快取完全對齊。

### 首次上線步驟

1. 在 GitHub 建立新儲存庫（例如命名為 `gojuon-techo`），並將本專案代碼推送到 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "Initial commit: 五十音手帖 PWA"
   git branch -M main
   git remote add origin https://github.com/<你的帳號>/<你的儲存庫名稱>.git
   git push -u origin main
   ```
2. 前往 GitHub 儲存庫頁面，打開 **Settings → Pages**。
3. 在 **Build and deployment → Source** 下拉選單選擇 **GitHub Actions**。
4. 切回儲存庫的 **Actions** 分頁，系統會自動執行 `Deploy to GitHub Pages` 工作流程（亦可點擊 **Run workflow** 手動觸發）；約 1 分鐘完成後即可獲得正式 HTTPS 網址 `https://<你的帳號>.github.io/<你的儲存庫名稱>/`。
5. 日後每次推送更新到 `main` 分支，GitHub Actions 都會自動重新打包並更新網站。

### 本機手動模擬子路徑建置（選用）

如需在本機測試特定子路徑打包效果，可設定 `VITE_BASE_PATH`：

```bash
# macOS / Linux
VITE_BASE_PATH=/gojuon-techo/ npm run build

# Windows PowerShell
$env:VITE_BASE_PATH="/gojuon-techo/"; npm run build
```
*(未設定 `VITE_BASE_PATH` 時預設為 `'/'`，可直接部署至 Cloudflare Pages 或 Vercel 根網域：`Build command` 填 `npm run build`、`Output directory` 填 `dist`。)*

> **重要提醒（固定網址與進度備份）**：
> 瀏覽器的 `localStorage` 學習進度、設定與錯題記錄是**綁定網域（Origin）**儲存的（例如 `localhost`、`xxx.github.io` 與 `xxx.pages.dev` 各自獨立）。建議部署完成後**固定使用同一個網址**練習；若日後需要更換網址或跨手機／電腦同步，請先到應用程式內的「**進度 → 匯出進度**」下載或複製 JSON 備份，再於新網址「**匯入進度**」還原。

---

## 三、在手機安裝成離線獨立 App（加入主畫面）

部署取得 **HTTPS 網址**後，於手機開啟網頁一次，Service Worker 便會自動快取介面、程式與 92 個 KanjiVG 筆順檔：

- **iPhone / iPad（iOS Safari）**：
  1. 使用 **Safari** 開啟已部署的 HTTPS 網址（請勿使用社交軟件內建瀏覽器）。
  2. 點擊底部工具列的 **「分享」圖示**（方格配向上箭頭）。
  3. 往下滑選擇 **「加入主畫面」** → 點擊右上角 **「新增」**。
  4. 之後直接從主畫面「五十音手帖」圖示開啟，即可以全螢幕獨立 App 模式離線練習。

- **Android（Chrome）**：
  1. 使用 **Chrome** 開啟已部署的 HTTPS 網址。
  2. 點擊網址列彈出的 **「安裝應用程式」** 提示，或點右上角選單（`⋮`）→ **「加到主畫面」／「安裝應用程式」**。
  3. 安裝完成後即可在主畫面離線開啟。

---

## 四、語音朗讀說明

本應用程式採用瀏覽器內建 **Web Speech API（`ja-JP`）**，無需付費 API 金鑰：
- **iPhone / iPad**：若未聽見日語朗讀，可到「設定 → 輔助使用 → 朗讀內容 → 聲音 → 日文」下載高音質語音（例如 Kyoko）。
- **Android**：可到「設定 → 系統 → 語言與輸入法 → 文字轉語音輸出」確認已啟用日語語音資料。
- **Windows / macOS**：於系統語音設定新增「日文（日本）」語音包即可流暢播放。
