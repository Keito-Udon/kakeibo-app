import { describe, expect, it } from "vitest";

import { splitMemberTotals } from "@/lib/member-summary";

// 012 FR-001, FR-002, FR-004
describe("splitMemberTotals", () => {
  const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ amount: (n - i) * 100 }));

  it("shows everyone up to five rows", () => {
    expect(splitMemberTotals(rows(5))).toEqual({ top: rows(5), rest: null });
  });

  it("shows five rows and sums up the others", () => {
    const { top, rest } = splitMemberTotals(rows(8));
    expect(top).toEqual(rows(8).slice(0, 5));
    expect(rest).toEqual({ count: 3, amount: 600 });
  });
});
