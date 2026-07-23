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

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: TAIPEI_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
