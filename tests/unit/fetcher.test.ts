import { afterEach, describe, expect, it, vi } from "vitest";

import { fetcher, fetchWithTimeout, sendJson, TIMEOUT_MS } from "@/lib/fetcher";

// 030 FR-004
describe("Web版の通信の打ち切り", () => {
  afterEach(() => vi.restoreAllMocks());

  it("20秒以内に打ち切る", () => {
    expect(TIMEOUT_MS).toBeLessThanOrEqual(20_000);
  });

  it.each([
    ["fetcher", () => fetcher("/x")],
    ["sendJson", () => sendJson("POST", "/x", {})],
    ["fetchWithTimeout", () => fetchWithTimeout("/x")],
  ])("%s は打ち切りを付けて送る", async (_name, call) => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    await call();
    expect(timeout).toHaveBeenCalledWith(TIMEOUT_MS);
    expect(fetch.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });
});
