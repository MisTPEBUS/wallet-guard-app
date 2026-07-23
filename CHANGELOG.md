# Changelog

## [Unreleased]

- 新增自然語言記帳、收據辨識、分類建議三個 AI 端點與可取消的快速記帳 Sheet。
- 快速記帳支援 AI 預填後確認、低信心提醒、失敗保留輸入並切換手動表單。
- 專案套件管理器切換為 pnpm，加入 Zod 4 相容的 AI SDK 與 Zustand。
- 新增桌面固定 Sidebar、行動版 Bottom Navigation、快速新增與使用者選單。
- 完成交易新增、編輯、刪除與 Server Action 雙快取失效流程。
- 完成依日期分組、當日小計、URL 篩選及 `(occurredAt, id)` cursor 分頁交易列表。
- 完成分類新增、改名、換圖示、12 色票、排序與封存管理。
- 新增交易／分類 Zod 契約、service 歸屬測試與表單契約測試。
- 專案規範統一為精確釘選的 Prisma 7。
- 完成總預算與分類預算設定、三級即時狀態、Dashboard 預算卡片與交易跨門檻提醒。
- 完成收支摘要、分類佔比、近六個月趨勢與分類月度比較報表。
