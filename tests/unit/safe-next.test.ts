import { describe, expect, it } from "vitest";

import { safeNextPath } from "@/lib/safe-next";

// 011 FR-004: 移動先は招待の画面だけ
describe("safeNextPath", () => {
  it("accepts invite pages", () => {
    const path = "/invite/1b4e28ba-2fa1-11d2-883f-0016d3cca427";
    expect(safeNextPath(path)).toBe(path);
  });

  it("falls back to the top page for anything else", () => {
    for (const value of [
      undefined,
      null,
      "",
      "/members",
      "https://example.com/invite/abc",
      "//example.com",
      "/invite/../members",
      "/invite/abc?x=1",
      "/invite/abc\n",
      ["/invite/abc"],
    ]) {
      expect(safeNextPath(value)).toBe("/");
    }
  });
});
