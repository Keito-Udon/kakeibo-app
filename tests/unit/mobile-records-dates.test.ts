import { describe, expect, it } from "vitest";

import * as webCalendar from "@/lib/calendar";
import * as webDate from "@/lib/date";
import * as webFormat from "@/lib/format";
import * as dates from "../../mobile/src/records/dates";
import * as format from "../../mobile/src/records/format";

// 016 research.md #2: アプリに書いた処理が、Web版と同じ結果になること
describe("日付（017 research.md #1）", () => {
  it.each([
    "2026-12-31T14:59:00Z",
    "2026-12-31T15:00:00Z",
    "2027-02-28T23:00:00Z",
  ])("今日は日本時間（%s）", (now) => {
    expect(dates.todayJst(new Date(now))).toBe(webDate.todayJst(new Date(now)));
  });

  it.each(["2026-01", "2026-02", "2028-02", "2026-12"])("マス目と月の移動（%s）", (ym) => {
    expect(dates.monthGrid(ym)).toEqual(webCalendar.buildMonthGrid(ym));
    expect(dates.addMonths(ym, 1)).toBe(webDate.addMonths(ym, 1));
    expect(dates.addMonths(ym, -1)).toBe(webDate.addMonths(ym, -1));
  });

  it("日付の表示には曜日を付ける", () => {
    expect(format.formatDate("2026-12-27")).toBe("12月27日(日)");
  });
});

describe("金額の表示", () => {
  it.each([0, 5, 999, 1000, 9999, 10000, 12345, 50_000_000, -1234567])("%d", (amount) => {
    expect(format.formatYen(amount)).toBe(webFormat.formatYen(amount));
    expect(format.formatDayAmount(amount)).toBe(webFormat.formatDayAmount(amount));
  });

  it("年月", () => {
    expect(format.formatYearMonth("2026-09")).toBe(webFormat.formatYearMonth("2026-09"));
  });
});
