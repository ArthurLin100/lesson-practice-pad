# Lesson Practice Pad

純前端、免後端伺服器的國小課後練習網頁（支援直接部署於 GitHub Pages）。

## 特色

- **115 學年度南一版題綱內建**：已內建 **一年級（數學、生活）** 與 **五年級（數學、自然科學、社會）** 上、下學期完整單元與小節架構，並保留 1～6 年級 JSON 無痛擴充結構。
- **超低／零 Token 消耗架構**：
  1. **數學動態公式出題器**：一、五年級共 38 個數學單元皆內建參數化隨機產生器，支援切換 **「計算＋應用混合」**、**「純計算題（不出應用題）」**、**「專練文字應用題」**，0 Token 瞬間出題且答案 100% 精準。
  2. **結構化知識表展開題庫**：自然、社會、生活內建超過 1,500+ 道不重複的知識表展開與精選考題（含白話詳解），不設定 API Key 也能直接刷題。
  3. **Gemini AI 新題與本機快取沉澱**：串接瀏覽器端 Gemini API（僅在數學科動態開啟驗算草稿、非數學科自動關閉省約 50% Output Token），AI 出過的新題自動存入本機 `localStorage` 題庫池重複使用，並可匯出 JSON 備份。
  4. **前端懶載入注音字型**：內建開源「注音芫荽（BpmfIansui）」字型，僅在開啟注音模式（預設一、二年級）時下載並快取，AI 端只需輸出純國字。

## 本機啟動與測試

```bash
npm install
npm test
npm run dev
```

## 部署至 GitHub Pages

1. 將此資料夾推送到 GitHub Repository 的 `main` 分支。
2. 至 GitHub Repository ➔ **Settings** ➔ **Pages**，將 **Source** 設為 **GitHub Actions**。
3. 內建的 `.github/workflows/deploy.yml` 即會自動打包並發布網站。
