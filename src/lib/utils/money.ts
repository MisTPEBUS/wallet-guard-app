const MAX_MAJOR_AMOUNT = 21_474_836.47;

const currencyFormatter = new Intl.NumberFormat("zh-TW", {
  style: "currency",
  currency: "TWD",
  maximumFractionDigits: 0,
});

export function toMinor(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > MAX_MAJOR_AMOUNT) {
    throw new RangeError("金額超出可接受範圍");
  }

  return Math.round(value * 100);
}

export function toMajor(value: number): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError("最小單位金額必須是安全整數");
  }

  return value / 100;
}

export function formatMoney(valueMinor: number): string {
  return currencyFormatter.format(toMajor(valueMinor)).replace(/^\$/, "NT$");
}
