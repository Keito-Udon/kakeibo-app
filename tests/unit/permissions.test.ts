import { describe, expect, it } from "vitest";

import { canModifyExpense } from "@/lib/permissions";

// 008 FR-030
describe("canModifyExpense", () => {
  const expense = { createdById: "author" };

  it("allows the author and admins only", () => {
    expect(canModifyExpense("author", "MEMBER", expense)).toBe(true);
    expect(canModifyExpense("boss", "ADMIN", expense)).toBe(true);
    expect(canModifyExpense("other", "MEMBER", expense)).toBe(false);
  });
});
