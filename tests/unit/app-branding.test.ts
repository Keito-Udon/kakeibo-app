import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { APP_NAME } from "@/lib/app-info";

// 023 FR-001、research.md #1
const { expo } = JSON.parse(readFileSync("mobile/app.json", "utf8"));

describe("名前", () => {
  it("Web版とアプリで「さいふの輪」", () => {
    expect(APP_NAME).toBe("さいふの輪");
    expect(expo.name).toBe(APP_NAME);
  });

  it("内部で使う名前は変えない（FR-004）", () => {
    expect(expo.slug).toBe("kakeibo");
    expect(expo.scheme).toBe("kakeibo");
  });
});
