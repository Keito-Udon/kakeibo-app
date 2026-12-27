// 金額と日付の表示。Web版の lib/format.ts と同じ形
import { weekday } from "./dates";

export const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

const withCommas = (value: number) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export const formatYen = (amount: number) => `${withCommas(amount)}円`;

// 日付のマスは幅が狭いので、1万円以上は万単位にする
export function formatDayAmount(amount: number): string {
  if (amount < 10000) return withCommas(amount);
  return `${Math.round(amount / 1000) / 10}万`;
}

export function formatYearMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  return `${year}年${month}月`;
}

export function formatDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}月${day}日(${WEEKDAYS[weekday(date)]})`;
}
