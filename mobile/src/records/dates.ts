// 日付は "YYYY-MM-DD"、年月は "YYYY-MM" の文字のまま扱う（017 research.md #1）
const pad = (n: number) => String(n).padStart(2, "0");

// 日本は夏時間がないので、9時間進めた UTC の日付が日本の日付になる
export function todayJst(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60_000).toISOString().slice(0, 10);
}

const parts = (yearMonth: string) => yearMonth.split("-").map(Number);

export function addMonths(yearMonth: string, months: number): string {
  const [year, month] = parts(yearMonth);
  const date = new Date(Date.UTC(year, month - 1 + months, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

export function weekday(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = 日曜
}

// 日曜始まり7列の月のマス目。月の前後の空きは null
export function monthGrid(yearMonth: string): (string | null)[][] {
  const [year, month] = parts(yearMonth);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (string | null)[] = Array(weekday(`${yearMonth}-01`)).fill(null);
  for (let day = 1; day <= days; day++) cells.push(`${yearMonth}-${pad(day)}`);
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
