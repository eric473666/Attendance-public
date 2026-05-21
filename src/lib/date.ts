export const BUSINESS_TIME_ZONE = "Asia/Shanghai";

function getBusinessDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day") };
}

function dateOnlyFromParts(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day));
}

export function getDayRange(date = new Date()) {
  const { year, month, day } = getBusinessDateParts(date);
  const start = dateOnlyFromParts(year, month, day);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

export function getDbDateOnly(date = new Date()) {
  const { year, month, day } = getBusinessDateParts(date);
  return dateOnlyFromParts(year, month, day);
}

export function getMonthRange(month: string) {
  const [year, monthIndex] = month.split("-").map(Number);
  if (!year || !monthIndex || monthIndex < 1 || monthIndex > 12) {
    throw new Error("月份格式应为 YYYY-MM");
  }
  return {
    start: dateOnlyFromParts(year, monthIndex, 1),
    end: monthIndex === 12 ? dateOnlyFromParts(year + 1, 1, 1) : dateOnlyFromParts(year, monthIndex + 1, 1),
  };
}

export function getWeekRange(date = new Date()) {
  const start = getDbDateOnly(date);
  const day = toWeekday(start);
  start.setUTCDate(start.getUTCDate() - day + 1);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);
  return { start, end };
}

export function getWeekDays(date = new Date()) {
  const { start } = getWeekRange(date);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    return day;
  });
}

export function currentWeekValue() {
  const now = getDbDateOnly();
  const firstDay = dateOnlyFromParts(now.getUTCFullYear(), 1, 1);
  const days = Math.floor((now.getTime() - firstDay.getTime()) / 86400000);
  const week = Math.ceil((days + toWeekday(firstDay)) / 7);
  return `${now.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function getWeekRangeFromValue(value: string) {
  const match = value.match(/^(\d{4})-W(\d{2})$/);
  if (!match) return getWeekRange();
  const year = Number(match[1]);
  const week = Number(match[2]);
  const firstDay = dateOnlyFromParts(year, 1, 1);
  const start = new Date(firstDay);
  start.setUTCDate(firstDay.getUTCDate() + (week - 1) * 7 - toWeekday(firstDay) + 1);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);
  return { start, end };
}

export function toWeekday(date: Date) {
  const { year, month, day: monthDay } = getBusinessDateParts(date);
  const day = dateOnlyFromParts(year, month, monthDay).getUTCDay();
  return day === 0 ? 7 : day;
}

export function combineDateAndTime(date: Date, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hours - 8, minutes, 0, 0));
}

export function formatDate(date: Date) {
  return date.toLocaleDateString("zh-CN", { timeZone: BUSINESS_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString("zh-CN", { timeZone: BUSINESS_TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false });
}

export function currentMonthValue() {
  const { year, month } = getBusinessDateParts();
  return `${year}-${String(month).padStart(2, "0")}`;
}
