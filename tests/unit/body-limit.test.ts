import { describe, expect, it } from "vitest";

import { readJson } from "@/lib/api/body";

// 020 FR-004、research.md #5
const LIMIT = 100 * 1024;
const post = (body: BodyInit) =>
  new Request("http://localhost/x", { method: "POST", body, duplex: "half" } as RequestInit);
// {"a":"..."} の全体がちょうど size バイトになる本文
const json = (size: number) => JSON.stringify({ a: "x".repeat(size - 8) });

function chunked(text: string) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 1000) controller.enqueue(bytes.slice(i, i + 1000));
      controller.close();
    },
  });
}

describe("送信の大きさの上限", () => {
  it("100KBちょうどは読める", async () => {
    await expect(readJson(post(json(LIMIT)))).resolves.toHaveProperty("a");
  });

  it.each([
    ["長さの申告がある送信", () => post(json(LIMIT + 1))],
    ["長さの申告がない送信", () => post(chunked(json(LIMIT + 1)))],
  ])("100KBを超える%sは413で断る", async (_name, request) => {
    await expect(readJson(request())).rejects.toMatchObject({ status: 413, code: "too_large" });
  });

  it("分けて届いた日本語も読める", async () => {
    const value = "あ".repeat(2000);
    await expect(readJson(post(chunked(JSON.stringify({ value }))))).resolves.toEqual({ value });
  });

  it("壊れた本文や本文なしは、空として扱う", async () => {
    await expect(readJson(post("{broken"))).resolves.toEqual({});
    await expect(readJson(new Request("http://localhost/x"))).resolves.toEqual({});
  });
});
