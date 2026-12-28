import { describe, expect, it } from "vitest";

import { newRequestId, REQUEST_ID_PATTERN } from "@/lib/request-id";
import { newRequestId as newAppRequestId } from "@/mobile/src/records/request-id";

// 030 research.md #1
describe("送信の番号", () => {
  it.each([
    ["Web版", newRequestId],
    ["アプリ", newAppRequestId],
  ])("%sは、決まった形で毎回違う", (_name, create) => {
    const ids = Array.from({ length: 1000 }, () => create());
    for (const id of ids) expect(id).toMatch(REQUEST_ID_PATTERN);
    expect(new Set(ids).size).toBe(1000);
  });
});
