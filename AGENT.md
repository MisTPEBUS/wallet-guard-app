# AGENT.md — AI Coding Agent 作業規範

本檔供 Claude Code、Cursor 等 coding agent 讀取。人類開發者請看 [DEVELOPMENT.md](./DEVELOPMENT.md)。

若你是 agent，**開工前先讀本檔全文**，再依任務讀取 [SPEC.md](./SPEC.md) 與 [ARCHITECTURE.md](./ARCHITECTURE.md) 的相關章節。

---

## 1. 專案速覽

單人記帳應用。Next.js 15 App Router + TypeScript strict + Tailwind 4 + shadcn/ui + Prisma 6（釘選，勿升 7）+ PostgreSQL(Render，已啟用 PgBouncer) + Auth.js v5(Google/LINE) + TanStack Query + Zustand + Zod + Vercel AI SDK(OpenAI)。部署於 Vercel `sin1`。

三條資料路徑，不可互換：
- **讀取** → Server Component 直接呼叫 `src/server/services/*`
- **寫入** → Server Action（`src/server/actions/*`）
- **AI** → Route Handler（`src/app/api/ai/*`）

---

## 2. 紅線（違反即為缺陷，不需討論）

1. **禁止 `any`。** 外部輸入用 `unknown` + Zod 解析。禁止 `as any`、`@ts-ignore`、`@ts-expect-error`（除非附上說明為何無法修正的註解）。
2. **禁止在 `src/server/` 以外 import `prisma`。** 元件需要資料時，由 RSC 取得後以 props 傳入。
3. **禁止查詢缺少 `userId` 過濾。** 任何 `prisma.transaction/budget/category` 的 `findMany`、`findFirst`、`update`、`delete` 都必須在 `where` 帶 `userId`。禁止使用 `findUnique` + 事後比對 ownership 的寫法，直接用 `findFirst({ where: { id, userId } })`。
4. **禁止從 client 傳入的資料取得 `userId`。** 唯一來源是 `await auth()`。
5. **禁止用浮點數處理金額。** 一律 `Int` 最小單位，經 `lib/utils/money.ts` 轉換。
6. **禁止用 `new Date()` 直接取月份邊界。** 一律走 `lib/utils/date.ts` 的台北時區函式。
7. **禁止 AI 端點直接寫入資料庫。** 解析結果回傳 client，由使用者確認後走 Server Action。
8. **禁止建立 `tailwind.config.js`。** Tailwind 4 用 `globals.css` 的 `@theme`。
9. **禁止在 Zustand store 存放伺服器資料清單。** store 只放 UI 狀態與跨步驟草稿。
9a. **禁止用 React Query 重抓 RSC 已提供的首屏資料。** React Query 只用於三件事：無限滾動（`useInfiniteQuery`）、AI 端點呼叫（`useMutation`）、寫入的樂觀更新。Dashboard 卡片與報表聚合由 Server Component 取得，不得再 `useQuery` 一次。邊界見 ARCHITECTURE §7.1。
9b. **禁止讓 `mutationFn` 直接打新的 REST 端點。** 寫入一律經由 Server Action，React Query 只是包在外層取得 pending/error 與樂觀更新能力。
9c. **寫入成功後兩套快取都要失效。** Server Action 內 `revalidatePath`（給 RSC），client hook 內 `invalidateQueries`（給 React Query）。只做一邊會出現「儲存了但畫面沒動」的症狀。
10. **禁止 service 層 import `next/*`。** service 必須能在無 Next.js 環境的 Vitest 中執行。
11. **禁止在 middleware 做真正的授權判斷。** middleware 只做 cookie 粗篩，授權在 Action 與 Route Handler 內執行。
12. **禁止硬刪除已被引用的 Category。** 改為 `isArchived = true`。
13. **禁止 arbitrary color 與硬編碼色值。** className 不得出現 `bg-[#4f46e5]`、`text-[rgb(...)]`、`style={{ color: '#333' }}`，也不得使用 Tailwind 內建色階（`text-green-500`、`bg-slate-900`）。所有顏色必須取自 `globals.css` 的 `@theme` token（`text-income`、`bg-primary`、`text-muted-foreground` 等）。需要新顏色時，先在 `:root` 與 `.dark` 定義變數並映射進 `@theme inline`，不可在元件端就地取色。同理，顏色不得使用 `dark:` 變體——深色模式由 token 統一處理。
14. **禁止手刻 shadcn 已提供的元件。** 需要 Button、Dialog、Select、Form、Popover、Calendar 等基礎元件時，執行 `npx shadcn@latest add <component>`，不要自己寫一個。自訂前先確認 shadcn 是否已有對應元件；若確實沒有（如金額輸入框），放在 `components/features/`，不要放進 `components/ui/`。
15. **禁止直接修改 `src/components/ui/`。** 該目錄視為 vendor。需要客製行為時往外包一層放在 `components/features/`（範例見 ARCHITECTURE §8.2）。唯一允許的內部修改是調整 `cva` 的 variant 定義與 token 引用；加入業務邏輯、資料存取或專案專屬 props 一律違規。
15a. **禁止 DESIGN.md §9 列出的視覺反模式。** 包含黑金/銅色配色、漸層與霓虹、紫藍 AI 漸層、emoji 當 icon、玻璃擬態、彩色陰影、膠囊按鈕、卡片內套卡片、裝飾性 icon、大面積留白撐版面。產生任何介面前先讀 DESIGN.md 全文。
16. **禁止升級 Prisma 至 7.x。** 本專案釘選 6.x，`package.json` 使用精確版本。若任務需要安裝或更新套件，不得移除版本鎖定，也不得執行會連帶升級 Prisma 的 `pnpm update`。v6 與 v7 的差異見 ARCHITECTURE §9.3。
17. **禁止讓 migration 走連線池。** `DATABASE_URL` 是 pooled（埠 6432），`DIRECT_URL` 是直連（埠 5432）。分工已由 `schema.prisma` 的 `directUrl` 宣告，不得在指令中覆寫 `DATABASE_URL` 來跑 `migrate`，也不得把兩者填成同一個正式環境位址。

---

## 3. 動手前的必要動作

| 情境 | 先做什麼 |
| --- | --- |
| 要改資料表 | 讀 SPEC §3，確認欄位語意；改完產生 migration，不可只改 schema |
| 要加功能 | 讀 FEATURES.md 對應條目的驗收條件，逐條對照 |
| 要加 AI 能力 | 讀 ARCHITECTURE §6，schema 放 `lib/ai/schemas.ts`，prompt 放 `lib/ai/prompts.ts` |
| 要動樣式 | 讀 DESIGN.md 全文（設計唯一真實來源）；技術機制見 ARCHITECTURE §8 |
| 要產出任何介面 | 讀 DESIGN.md，交付前對照其 §10 自我檢查清單 |
| 遇到帳戶/轉帳/儲蓄目標/定期收支/AI 助理 | 停下來問。這些在 DESIGN.md §11，屬未決範圍，不可自行擴充資料模型 |
| 要加用戶端資料抓取 | 讀 ARCHITECTURE §7.1，確認該情境屬於 React Query 的三種允許用途 |
| 要加 UI 元件 | 先查 shadcn 是否已有；有則 `npx shadcn@latest add`，沒有才在 `components/features/` 自建 |
| 要加分類色票 | 同步改三處：Prisma `CategoryColor` enum、`globals.css` 深淺兩組變數、`category-color.ts` 的兩個 `Record` |
| 要加相依套件 | 先在回覆中說明理由與替代方案，取得同意後再安裝；以 `-E` 安裝精確版本 |
| 要動資料庫連線設定 | 讀 ARCHITECTURE §9.2，確認 pooled 與 direct 的分工未被破壞 |

**不要為了通過型別檢查而放寬型別。** 若 `strict` 模式讓你想加 `as` 斷言，那通常代表設計有問題，先回報再動手。

---

## 4. 程式碼樣板

### Server Action

四步驟固定順序：授權 → 驗證 → 委派 service → revalidate。完整範例見 ARCHITECTURE §5。參數型別必須是 `unknown`，回傳型別必須是 `ActionResult<T>`。

### Service

```ts
// src/server/services/transaction.service.ts
import { prisma } from '@/server/db/prisma';
import type { CreateTransactionInput } from '@/lib/validation/transaction.schema';

export async function create(userId: string, input: CreateTransactionInput) {
  // 驗證分類確實屬於此使用者，且類型相符
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, userId, type: input.type, isArchived: false },
    select: { id: true },
  });

  if (!category) {
    throw new Error('CATEGORY_NOT_FOUND');
  }

  return prisma.transaction.create({
    data: { ...input, userId },
  });
}
```

Service 第一個參數固定是 `userId`，讓「忘記傳」變成編譯錯誤而非執行期漏洞。

### 元件

預設 Server Component。`'use client'` 只加在真正需要互動的葉節點。

```tsx
// Server Component：取數並傳遞
import { auth } from '@/server/auth/auth';
import * as reportService from '@/server/services/report.service';
import { CategoryPieChart } from '@/components/features/report/category-pie-chart';

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const session = await auth();
  if (!session?.user?.id) return null;

  const breakdown = await reportService.getCategoryBreakdown(
    session.user.id,
    month ?? currentPeriod(),
  );

  return <CategoryPieChart data={breakdown} />;
}
```

Next.js 15 的 `searchParams` 與 `params` 都是 Promise，必須 `await`。

---

## 5. 完成的定義

一項任務在滿足以下全部條件前，不得回報完成：

- [ ] `pnpm typecheck` 通過，零錯誤
- [ ] `pnpm lint` 通過，零警告
- [ ] `pnpm test` 通過
- [ ] 沒有新增 `any`、`as any`、`@ts-ignore`
- [ ] 沒有新增硬編碼色值、arbitrary value（`bg-[...]`）或 Tailwind 內建色階
- [ ] `src/components/ui/` 未被加入業務邏輯
- [ ] 新增的 service 方法有對應單元測試，且**至少一個測試驗證資料歸屬**
- [ ] 涉及 schema 變更時，migration 檔已產生並可套用
- [ ] `package.json` 的 Prisma 版本仍為釘選的 6.x
- [ ] 對照 FEATURES.md 的驗收條件逐條確認
- [ ] 新功能已補進 CHANGELOG.md 的 `[Unreleased]` 區塊

---

## 6. 回報格式

完成任務時，依此結構回報：

```
## 變更摘要
（一段話說明做了什麼）

## 檔案異動
- src/server/services/budget.service.ts（新增 getBudgetStatuses）
- ...

## 設計取捨
（有做出非顯而易見的決定時說明；沒有則省略此段）

## 驗證結果
typecheck / lint / test 的執行結果

## 待確認事項
（需要人類決定的問題；沒有則省略此段）
```

不要在回報中貼上完整檔案內容，只列出關鍵片段。

---

## 7. 何時停下來問

遇到以下情況**停止實作並提問**，不要自行假設：

- SPEC 與 FEATURES 對同一行為的描述互相矛盾
- 需求需要新增資料表，或改變既有欄位語意
- 需要引入新的相依套件
- 需要放寬 §2 的任一條紅線
- 需要處理金錢的四捨五入規則（進位方向會影響帳目正確性）
- 效能問題需要引入快取層或背景任務
- 任務描述中隱含 v1 範圍外的功能（見 FEATURES 排除清單）

猜錯需求的成本高於多問一句。

---

## 8. 反模式速查

| 反模式 | 為何錯 | 正確做法 |
| --- | --- | --- |
| `useEffect` 內 `fetch` 取交易列表 | 繞過 RSC，產生雙重載入狀態 | Server Component 直接 await service |
| Server Action 參數標成具體型別 | Action 是公開端點，型別非信任邊界 | 標 `unknown` 後 Zod 解析 |
| 把交易存進 Zustand 再渲染 | 第二套快取，與 RSC 失效時機不同 | props 傳遞，篩選條件放 URL |
| 用 `parseFloat` 處理金額 | 浮點誤差累積 | `Math.round(value * 100)` |
| 抓全部交易後在 Node 端 reduce 聚合 | 資料量成長後線性劣化 | Prisma `groupBy` / `aggregate` |
| 在 middleware 查資料庫做權限判斷 | Edge runtime 不支援 Prisma | middleware 粗篩，細判在 Action |
| 手寫 interface 描述 Prisma 查詢結果 | 與 schema 脫鉤，改欄位不會報錯 | `Prisma.XxxGetPayload<...>` |
| 為了讓測試過而 mock 掉 service | 測不到真正的查詢條件 | 用測試資料庫跑真實查詢 |
| `DATABASE_URL=... prisma migrate deploy` | 連線池不支援 Migrate 的單一連線模式 | 走 `DIRECT_URL`，分工已在 schema 宣告 |
| `pnpm update` 後才發現 Prisma 變 7 | 語意化版本範圍放行了主版本 | 以 `-E` 鎖定精確版本 |
| 在 `layout.tsx` 加 `'use client'` | 整棵子樹失去 RSC 能力 | 下推到葉節點元件 |
| `useQuery` 抓 Dashboard 預算狀態 | 與 RSC 形成雙軌快取 | RSC 取得後以 props 傳入 |
| `mutationFn` 內 `fetch('/api/transactions')` | 繞過 Server Action 的驗證與 revalidate | `mutationFn` 呼叫 Server Action |
| 寫入後只 `invalidateQueries` | RSC 快取未失效，預算進度條不動 | 兩套快取都要失效 |
| AI 解析後直接 `prisma.create` | 幻覺污染帳本，使用者失去控制 | 回傳 client，確認後才寫入 |
| `className={`bg-cat-${color}`}` | Tailwind 靜態掃描看不到，執行期沒有顏色 | 用 `CATEGORY_COLOR_CLASS` 完整字串映射 |
| `text-slate-900 dark:text-slate-100` | 顏色決策散落各元件 | `text-foreground`，深色由 token 處理 |
| 在 `components/ui/button.tsx` 內加業務判斷 | 下次 `shadcn add --overwrite` 會遺失 | 包一層放 `components/features/` |
| 自己寫 Dialog / Select | shadcn 已提供且含無障礙處理 | `npx shadcn@latest add dialog select` |
| `Record<string, string>` 存色票映射 | 新增 enum 值時不會編譯錯誤 | `Record<CategoryColor, string>` |
