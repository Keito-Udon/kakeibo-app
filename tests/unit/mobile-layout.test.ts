import { describe, expect, it } from "vitest";

import { dayCircleSize, GRID_MAX_SCALE, isLargeText, menuWidth } from "@/mobile/src/layout";

// 029 spec US1
describe("文字の大きさに合わせた並べ方", () => {
  it("通常の大きさでは、今の見た目のまま", () => {
    expect(isLargeText(1)).toBe(false);
    expect(isLargeText(1.12)).toBe(false);
    expect(menuWidth(1, 390)).toBe(208);
    expect(dayCircleSize(1)).toBe(26);
  });

  it("文字が大きい場合は、縦に並べる", () => {
    expect(isLargeText(1.35)).toBe(true);
    expect(isLargeText(3.1)).toBe(true);
  });

  it("一覧は広げるが、画面からはみ出さない", () => {
    expect(menuWidth(1.35, 390)).toBe(281);
    expect(menuWidth(3.1, 320)).toBe(296);
  });

  it("日付の丸は、文字の拡大の上限まで大きくする", () => {
    expect(dayCircleSize(3.1)).toBe(Math.round(26 * GRID_MAX_SCALE));
    expect(dayCircleSize(0.82)).toBe(26);
  });
});
