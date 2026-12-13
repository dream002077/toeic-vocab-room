# TOEIC 字卡室

個人多益英文單字學習工具，提供英翻中翻卡、中文意思隨機排序、四段式評分、固定間隔／FSRS 排程、錯題專區、分類標籤、匯入匯出、學習統計及 Supabase 跨裝置同步。

## 網站部署

本專案使用 GitHub Pages。請在 GitHub Repository 的 **Settings → Pages** 將 Build and deployment Source 設為 **GitHub Actions**。之後推送至 main 分支會自動部署。

## Supabase 設定

請依照網站設定頁及 `supabase/SETUP.md` 建立 Supabase 專案、執行 SQL migration，並在應用程式設定頁輸入 Project URL 與 Publishable/anon public key。不可把 service_role 或 secret key 放進前端。

## 發音

字卡提供 en-US 與 en-GB 即時語音朗讀、自動播放及重聽。聲音由瀏覽器／裝置語音引擎提供，並非預先儲存的 MP3 音檔；不同裝置可用聲線可能不同。
