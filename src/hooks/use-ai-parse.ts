"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { z } from "zod";

import {
  parsedReceiptSchema,
  parsedTransactionSchema,
  type ParsedReceipt,
  type ParsedTransaction,
} from "@/lib/ai/schemas";

type ParseRequest =
  | { kind: "text"; text: string }
  | { kind: "receipt"; file: File };

type ParseResult =
  | { kind: "text"; data: ParsedTransaction }
  | { kind: "receipt"; data: ParsedReceipt };

const errorResponseSchema = z.object({
  error: z.string(),
});

async function responseError(response: Response): Promise<Error> {
  const body: unknown = await response.json().catch(() => null);
  const parsed = errorResponseSchema.safeParse(body);
  return new Error(
    parsed.success ? parsed.data.error : "AI 解析失敗，請改用手動輸入",
  );
}

export function useAiParse() {
  const controllerRef = useRef<AbortController | null>(null);

  const mutation = useMutation({
    mutationFn: async (request: ParseRequest): Promise<ParseResult> => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      try {
        if (request.kind === "text") {
          const response = await fetch("/api/ai/parse-text", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: request.text }),
            signal: controller.signal,
          });
          if (!response.ok) throw await responseError(response);
          return {
            kind: "text",
            data: parsedTransactionSchema.parse(await response.json()),
          };
        }

        const formData = new FormData();
        formData.set("file", request.file);
        const response = await fetch("/api/ai/parse-receipt", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        if (!response.ok) throw await responseError(response);
        return {
          kind: "receipt",
          data: parsedReceiptSchema.parse(await response.json()),
        };
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
      }
    },
  });

  return {
    ...mutation,
    cancel: () => controllerRef.current?.abort(),
  };
}
