"use client";

import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { toMajor, toMinor } from "@/lib/utils/money";

interface AmountInputProps {
  value: number;
  onChange: (amountMinor: number) => void;
  onBlur?: () => void;
  disabled?: boolean;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

export function AmountInput({
  value,
  onChange,
  onBlur,
  ...props
}: AmountInputProps) {
  const [displayValue, setDisplayValue] = useState(
    value > 0 ? String(toMajor(value)) : "",
  );

  useEffect(() => {
    setDisplayValue(value > 0 ? String(toMajor(value)) : "");
  }, [value]);

  return (
    <div className="relative">
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className="pr-12 tabular-nums"
        value={displayValue}
        onChange={(event) => {
          const next = event.target.value;
          if (!/^\d*(\.\d{0,2})?$/.test(next)) return;
          setDisplayValue(next);
          if (!next || next === ".") {
            onChange(0);
            return;
          }
          const amount = Number(next);
          if (!Number.isFinite(amount)) return;
          try {
            onChange(toMinor(amount));
          } catch {
            onChange(0);
          }
        }}
        onBlur={() => {
          setDisplayValue(value > 0 ? String(toMajor(value)) : "");
          onBlur?.();
        }}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-text-assistive">
        元
      </span>
    </div>
  );
}
