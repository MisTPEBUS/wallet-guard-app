"use client";

import { AlertTriangle, FileImage, TextCursorInput } from "lucide-react";
import { useMemo, useState } from "react";

import type { CreateTransactionCategory } from "@/components/features/transaction/create-transaction-dialog";
import { TransactionForm } from "@/components/features/transaction/transaction-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAiParse } from "@/hooks/use-ai-parse";
import { useIsMobile } from "@/hooks/use-mobile";
import { compressReceiptImage } from "@/lib/ai/compress-receipt-image";
import { mapParsedTransaction } from "@/lib/ai/map-parsed-transaction";
import { useQuickEntryStore } from "@/stores/quick-entry.store";

interface QuickEntrySheetProps {
  categories: CreateTransactionCategory[];
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function QuickEntrySheet({ categories }: QuickEntrySheetProps) {
  const isMobile = useIsMobile();
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const parser = useAiParse();
  const {
    isOpen,
    kind,
    status,
    rawInput,
    draft,
    errorMessage,
    close,
    setKind,
    setRawInput,
    setParsing,
    setDraft,
    setError,
    cancelParsing,
    useManualEntry,
    reset,
  } = useQuickEntryStore();

  const initialValues = useMemo(() => {
    if (!draft) return null;
    try {
      return mapParsedTransaction(draft, categories, {
        source: kind === "text" ? "AI_TEXT" : "AI_RECEIPT",
        rawInput: kind === "text" ? rawInput : undefined,
      });
    } catch {
      return null;
    }
  }, [categories, draft, kind, rawInput]);

  async function parseText() {
    const text = rawInput.trim();
    if (!text) {
      setError("請先輸入一段記帳文字，已輸入的內容會保留");
      return;
    }
    setParsing();
    try {
      const result = await parser.mutateAsync({ kind: "text", text });
      setDraft(result.data);
    } catch (error) {
      if (isAbortError(error)) {
        cancelParsing();
        return;
      }
      setError(
        error instanceof Error
          ? `${error.message}；已保留原始輸入，可重試或改用手動表單`
          : "AI 解析失敗；已保留原始輸入，可重試或改用手動表單",
      );
    }
  }

  async function parseReceipt() {
    if (!receiptFile) {
      setError("請先選擇收據圖片");
      return;
    }
    setParsing();
    try {
      const compressed = await compressReceiptImage(receiptFile);
      const result = await parser.mutateAsync({
        kind: "receipt",
        file: compressed,
      });
      setDraft(result.data);
    } catch (error) {
      if (isAbortError(error)) {
        cancelParsing();
        return;
      }
      setError(
        error instanceof Error
          ? `${error.message}；原圖未保存，可重試或改用手動表單`
          : "收據解析失敗；原圖未保存，可重試或改用手動表單",
      );
    }
  }

  function handleOpenChange(open: boolean) {
    if (open) return;
    parser.cancel();
    setReceiptFile(null);
    close();
  }

  function cancel() {
    parser.cancel();
    cancelParsing();
  }

  const manualValues =
    kind === "text"
      ? {
          source: "AI_TEXT" as const,
          rawInput,
        }
      : {
          source: "AI_RECEIPT" as const,
        };
  const textInputInvalid =
    status === "error" && kind === "text" && rawInput.trim().length === 0;
  const receiptInputInvalid =
    status === "error" && kind === "receipt" && receiptFile === null;

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className="max-h-svh w-full overflow-y-auto border-border bg-card sm:max-w-md"
      >
        <SheetHeader className="border-b border-border-subtle text-left">
          <SheetTitle>快速記帳</SheetTitle>
          <SheetDescription>
            輸入一句話或上傳收據，確認內容後才會儲存。
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-6">
          {status === "idle" || status === "error" ? (
            <>
              <Tabs
                value={kind}
                onValueChange={(value) => {
                  if (value === "text" || value === "receipt") {
                    setKind(value);
                  }
                }}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="text">
                    <TextCursorInput aria-hidden="true" />
                    文字輸入
                  </TabsTrigger>
                  <TabsTrigger value="receipt">
                    <FileImage aria-hidden="true" />
                    收據上傳
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {kind === "text" ? (
                <div className="space-y-2">
                  <label htmlFor="quick-entry-text" className="text-sm font-medium">
                    記帳內容
                  </label>
                  <Textarea
                    id="quick-entry-text"
                    value={rawInput}
                    onChange={(event) => setRawInput(event.target.value)}
                    placeholder="例如：昨天計程車 250"
                    maxLength={500}
                    rows={4}
                    aria-invalid={textInputInvalid}
                    aria-describedby={
                      textInputInvalid ? "quick-entry-error" : undefined
                    }
                  />
                  <p className="text-xs text-text-assistive">
                    AI 只會預填表單，不會自動新增交易。
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <label htmlFor="receipt-image" className="text-sm font-medium">
                    收據圖片
                  </label>
                  <Input
                    id="receipt-image"
                    type="file"
                    accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      setReceiptFile(file);
                      setRawInput(file?.name ?? "");
                    }}
                    aria-invalid={receiptInputInvalid}
                    aria-describedby={
                      receiptInputInvalid ? "quick-entry-error" : undefined
                    }
                  />
                  <p className="text-xs tabular-nums text-text-assistive">
                    上限 8MB；上傳前壓縮為最寬 1600px、JPEG 0.8，原圖不保存。
                  </p>
                </div>
              )}

              {status === "error" && errorMessage ? (
                <div
                  id="quick-entry-error"
                  role="alert"
                  className="flex gap-2 rounded-lg bg-expense-subtle p-3 text-sm break-words tabular-nums text-expense"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p>{errorMessage}</p>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  onClick={() =>
                    void (kind === "text" ? parseText() : parseReceipt())
                  }
                >
                  {status === "error" ? "重新解析" : "開始解析"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={useManualEntry}
                >
                  改用手動表單
                </Button>
              </div>
            </>
          ) : null}

          {status === "parsing" ? (
            <div className="space-y-5" aria-live="polite">
              <div>
                <p className="text-sm font-semibold">
                  {kind === "text" ? "正在解析記帳內容" : "正在壓縮、上傳並辨識收據"}
                </p>
                <p className="mt-1 text-xs text-text-assistive">
                  通常需要幾秒鐘，期間可安全取消。
                </p>
              </div>
              <div className="space-y-3" aria-hidden="true">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={cancel}
              >
                取消解析
              </Button>
            </div>
          ) : null}

          {status === "review" && draft ? (
            <div className="space-y-5">
              <div>
                <p className="text-sm font-semibold">確認解析結果</p>
                <p className="mt-1 text-xs text-text-assistive">
                  所有欄位都可以修改，按下儲存後才會寫入帳本。
                </p>
              </div>
              {draft.confidence < 0.7 ? (
                <div
                  role="alert"
                  className="flex gap-2 rounded-lg bg-warning-subtle p-3 text-sm tabular-nums text-warning"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p>
                    解析信心較低（
                    <span className="tabular-nums">
                      {Math.round(draft.confidence * 100)}%
                    </span>
                    ），請仔細確認金額、日期與分類。
                  </p>
                </div>
              ) : null}
              {initialValues ? (
                <TransactionForm
                  key={`${kind}-${draft.occurredAt}-${draft.amountMinor}`}
                  categories={categories}
                  initialValues={initialValues}
                  enableCategorySuggestion={false}
                  onSuccess={() => {
                    setReceiptFile(null);
                    close();
                  }}
                />
              ) : (
                <div
                  role="alert"
                  className="space-y-3 rounded-lg bg-expense-subtle p-3 text-sm text-expense"
                >
                  <p>解析結果的分類已無法使用，請改用手動表單重新選擇。</p>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={useManualEntry}
                  >
                    改用手動表單
                  </Button>
                </div>
              )}
            </div>
          ) : null}

          {status === "manual" ? (
            <div className="space-y-5">
              <div>
                <p className="text-sm font-semibold">手動輸入</p>
                <p className="mt-1 text-xs break-words text-text-assistive">
                  {kind === "text" && rawInput
                    ? `原始輸入已保留：${rawInput}`
                    : "請填寫交易內容，收據原圖不會保存。"}
                </p>
              </div>
              <TransactionForm
                key={`manual-${kind}`}
                categories={categories}
                initialValues={manualValues}
                onSuccess={() => {
                  setReceiptFile(null);
                  close();
                }}
              />
            </div>
          ) : null}

          {status === "review" || status === "manual" ? (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={reset}
            >
              返回重新輸入
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
