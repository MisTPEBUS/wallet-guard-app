const TAIPEI_TIME_ZONE = "Asia/Taipei";
const TAIPEI_OFFSET_HOURS = 8;
const PERIOD_PATTERN = /^(?<year>\d{4})-(?<month>0[1-9]|1[0-2])$/;

function parsePeriod(period: string): { year: number; monthIndex: number } {
  const match = PERIOD_PATTERN.exec(period);
  const year = Number(match?.groups?.year);
  const month = Number(match?.groups?.month);

  if (!Number.isInteger(year) || !Number.isInteger(month)) {
    throw new RangeError("月份格式必須為 YYYY-MM");
  }

  return { year, monthIndex: month - 1 };
}

function taipeiMidnightAsUtc(year: number, monthIndex: number): Date {
  return new Date(
    Date.UTC(year, monthIndex, 1) - TAIPEI_OFFSET_HOURS * 60 * 60 * 1000,
  );
}

export function getMonthRange(period: string): { start: Date; end: Date } {
  const { year, monthIndex } = parsePeriod(period);

  return {
    start: taipeiMidnightAsUtc(year, monthIndex),
    end: taipeiMidnightAsUtc(year, monthIndex + 1),
  };
}

export function currentPeriod(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TAIPEI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = parts.find(({ type }) => type === "year")?.value;
  const month = parts.find(({ type }) => type === "month")?.value;

  if (!year || !month) {
    throw new Error("無法取得台北時區月份");
  }

  return `${year}-${month}`;
}

export function shiftPeriod(period: string, monthOffset: number): string {
  if (!Number.isInteger(monthOffset)) {
    throw new RangeError("月份位移必須是整數");
  }

  const { year, monthIndex } = parsePeriod(period);
  const absoluteMonth = year * 12 + monthIndex + monthOffset;
  const shiftedYear = Math.floor(absoluteMonth / 12);
  const shiftedMonthIndex = absoluteMonth - shiftedYear * 12;

  return `${shiftedYear}-${String(shiftedMonthIndex + 1).padStart(2, "0")}`;
}

export function periodsEndingAt(period: string, count: number): string[] {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("月份數量必須是正整數");
  }

  return Array.from({ length: count }, (_, index) =>
    shiftPeriod(period, index - count + 1),
  );
}

export function currentTaipeiDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TAIPEI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find(({ type }) => type === "year")?.value;
  const month = parts.find(({ type }) => type === "month")?.value;
  const day = parts.find(({ type }) => type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("無法取得台北日期");
  }

  return `${year}-${month}-${day}`;
}

export function taipeiDateToUtc(value: string): Date {
  const match = /^(?<year>\d{4})-(?<month>0[1-9]|1[0-2])-(?<day>0[1-9]|[12]\d|3[01])$/.exec(
    value,
  );
  const year = Number(match?.groups?.year);
  const month = Number(match?.groups?.month);
  const day = Number(match?.groups?.day);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new RangeError("日期格式必須為 YYYY-MM-DD");
  }

  const date = new Date(
    Date.UTC(year, month - 1, day) - TAIPEI_OFFSET_HOURS * 60 * 60 * 1000,
  );
  if (formatDateInput(date) !== value) {
    throw new RangeError("日期不存在");
  }
  return date;
}

export function formatDateInput(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TAIPEI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find(({ type }) => type === "year")?.value;
  const month = parts.find(({ type }) => type === "month")?.value;
  const day = parts.find(({ type }) => type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("無法格式化台北日期");
  }

  return `${year}-${month}-${day}`;
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: TAIPEI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
