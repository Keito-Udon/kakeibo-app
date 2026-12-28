import { describe, expect, it } from "vitest";

import { newRequestId, REQUEST_ID_PATTERN } from "@/lib/request-id";

// 030 research.md #1
describe("送信の番号", () => {
  it("決まった形で、毎回違う", () => {
    const ids = Array.from({ length: 1000 }, () => newRequestId());
    for (const id of ids) expect(id).toMatch(REQUEST_ID_PATTERN);
    expect(new Set(ids).size).toBe(1000);
  });
});
