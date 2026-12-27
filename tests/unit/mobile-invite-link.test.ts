import { describe, expect, it } from "vitest";

import { parseInviteToken } from "../../mobile/src/groups/invite-link";

const token = "3f2b9c1e-8a47-4d2b-9f10-5c6d7e8f9a0b";

describe("招待リンクの読み取り（016 US3）", () => {
  it.each([
    ["URL全体", `http://localhost:3000/invite/${token}`],
    ["前後の空白", `  https://example.com/invite/${token}\n`],
    ["説明の文が混ざる", `「家族」への招待です\nhttps://example.com/invite/${token} よろしく`],
    ["直後に日本語", `https://example.com/invite/${token}です`],
    ["値だけ", token],
  ])("%s", (_name, text) => {
    expect(parseInviteToken(text)).toBe(token);
  });

  it.each(["", "こんにちは", "https://example.com/", "https://example.com/invite/", "../me"])(
    "リンクでない文字 %j は null",
    (text) => {
      expect(parseInviteToken(text)).toBeNull();
    },
  );
});
