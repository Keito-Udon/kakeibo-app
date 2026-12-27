import { describe, expect, it } from "vitest";

import { tipFor, TIPS } from "../../mobile/src/tips";

// 021 US3、research.md #3
describe("本日の豆知識", () => {
  it("30件で、重複や空の文がない", () => {
    expect(TIPS).toHaveLength(30);
    expect(new Set(TIPS).size).toBe(30);
    expect(TIPS.every((tip) => tip.trim().length > 0)).toBe(true);
  });

  it("同じ日は同じ文、翌日は次の文", () => {
    expect(tipFor("2026-12-27")).toBe(tipFor("2026-12-27"));
    const index = TIPS.indexOf(tipFor("2026-12-27"));
    expect(tipFor("2026-12-28")).toBe(TIPS[(index + 1) % 30]);
  });

  it("30日で一巡し、月と年をまたいでも続く", () => {
    const days = Array.from({ length: 30 }, (_, i) =>
      new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10),
    );
    expect(new Set(days.map(tipFor)).size).toBe(30);
    expect(tipFor("2027-01-19")).toBe(tipFor("2026-12-20"));
  });
});
