"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import {
  categorySuggestionResponseSchema,
  type CategorySuggestionResponse,
} from "@/lib/ai/schemas";
import type { TransactionType } from "@/generated/prisma/browser";

interface SuggestCategoryInput {
  merchant: string;
  type: TransactionType;
}

export function useCategorySuggestion() {
  const controllerRef = useRef<AbortController | null>(null);
  const mutation = useMutation({
    mutationFn: async (
      input: SuggestCategoryInput,
    ): Promise<CategorySuggestionResponse | null> => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      try {
        const response = await fetch("/api/ai/suggest-category", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
          signal: controller.signal,
        });
        if (!response.ok) return null;
        const parsed = categorySuggestionResponseSchema.safeParse(
          await response.json(),
        );
        return parsed.success ? parsed.data : null;
      } catch {
        return null;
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
