"use client";

import { create } from "zustand";

import type {
  ParsedReceipt,
  ParsedTransaction,
} from "@/lib/ai/schemas";

export type QuickEntryKind = "text" | "receipt";
export type QuickEntryStatus =
  | "idle"
  | "parsing"
  | "review"
  | "manual"
  | "error";

interface QuickEntryState {
  isOpen: boolean;
  kind: QuickEntryKind;
  status: QuickEntryStatus;
  rawInput: string;
  draft: ParsedTransaction | ParsedReceipt | null;
  errorMessage: string | null;
  open: () => void;
  close: () => void;
  setKind: (kind: QuickEntryKind) => void;
  setRawInput: (rawInput: string) => void;
  setParsing: () => void;
  setDraft: (draft: ParsedTransaction | ParsedReceipt) => void;
  setError: (message: string) => void;
  cancelParsing: () => void;
  useManualEntry: () => void;
  reset: () => void;
}

const initialState = {
  isOpen: false,
  kind: "text" as const,
  status: "idle" as const,
  rawInput: "",
  draft: null,
  errorMessage: null,
};

export const useQuickEntryStore = create<QuickEntryState>((set) => ({
  ...initialState,
  open: () => set({ ...initialState, isOpen: true }),
  close: () => set(initialState),
  setKind: (kind) =>
    set({
      kind,
      status: "idle",
      rawInput: "",
      draft: null,
      errorMessage: null,
    }),
  setRawInput: (rawInput) => set({ rawInput }),
  setParsing: () => set({ status: "parsing", errorMessage: null }),
  setDraft: (draft) =>
    set({ draft, status: "review", errorMessage: null }),
  setError: (errorMessage) =>
    set({ status: "error", draft: null, errorMessage }),
  cancelParsing: () => set({ status: "idle", errorMessage: null }),
  useManualEntry: () =>
    set({ status: "manual", draft: null, errorMessage: null }),
  reset: () => set({ ...initialState, isOpen: true }),
}));
