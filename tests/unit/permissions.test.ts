import { describe, expect, it } from "vitest";

import { canModifyRecord } from "@/lib/permissions";

// 008 FR-030
describe("canModifyRecord", () => {
  const expense = { createdById: "author" };

  it("allows the author and admins only", () => {
    expect(canModifyRecord("author", "MEMBER", expense)).toBe(true);
    expect(canModifyRecord("boss", "ADMIN", expense)).toBe(true);
    expect(canModifyRecord("other", "MEMBER", expense)).toBe(false);
  });
});
