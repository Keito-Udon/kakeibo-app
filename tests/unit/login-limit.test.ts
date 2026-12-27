import { describe, expect, it } from "vitest";

import { createAttemptLimit } from "@/lib/login-limit";

// 020 FR-001、research.md #1
const MINUTE = 60_000;

function setup() {
  let now = 0;
  const limit = createAttemptLimit(() => now);
  const fail = (ip: string, id: string, times: number) => {
    for (let i = 0; i < times; i++) expect(limit.take(ip, id)).toBe(true);
  };
  return { limit, fail, advance: (ms: number) => (now += ms) };
}

describe("失敗の回数の制限", () => {
  it("接続元とIDの組は15分に10回。別の接続元の本人は入れる", () => {
    const { limit, fail, advance } = setup();
    fail("1.1.1.1", "hanako", 10);
    expect(limit.take("1.1.1.1", "hanako")).toBe(false);
    expect(limit.take("2.2.2.2", "hanako")).toBe(true);
    advance(15 * MINUTE);
    expect(limit.take("1.1.1.1", "hanako")).toBe(true);
  });

  it("接続元は、IDを変えても合わせて15分に50回", () => {
    const { limit, fail } = setup();
    for (let id = 0; id < 5; id++) fail("1.1.1.1", `user${id}`, 10);
    expect(limit.take("1.1.1.1", "another")).toBe(false);
    expect(limit.take("2.2.2.2", "another")).toBe(true);
  });

  it("IDは、接続元を変えても合わせて1時間に100回", () => {
    const { limit, fail, advance } = setup();
    for (let ip = 0; ip < 10; ip++) fail(`ip${ip}`, "hanako", 10);
    expect(limit.take("new-ip", "hanako")).toBe(false);
    advance(60 * MINUTE);
    expect(limit.take("new-ip", "hanako")).toBe(true);
  });

  it("断った試行は、接続元やIDの回数に数えない", () => {
    const { limit, fail } = setup();
    fail("1.1.1.1", "hanako", 10);
    for (let i = 0; i < 200; i++) limit.take("1.1.1.1", "hanako");
    // 接続元は残り40回、IDは残り90回
    for (let id = 0; id < 4; id++) fail("1.1.1.1", `user${id}`, 10);
    for (let ip = 0; ip < 9; ip++) fail(`ip${ip}`, "hanako", 10);
    expect(limit.take("last", "hanako")).toBe(false);
  });

  it("接続元の制限で断る場合は、組の回数を使わない", () => {
    const { limit, fail, advance } = setup();
    for (let id = 0; id < 5; id++) fail("1.1.1.1", `user${id}`, 10);
    advance(14 * MINUTE);
    for (let i = 0; i < 20; i++) expect(limit.take("1.1.1.1", "hanako")).toBe(false);
    advance(MINUTE);
    fail("1.1.1.1", "hanako", 10);
  });

  it("成功すると組は消え、接続元とIDは今の1回だけ戻る", () => {
    const { limit, fail } = setup();
    fail("1.1.1.1", "hanako", 9);
    fail("1.1.1.1", "hanako", 1);
    limit.succeed("1.1.1.1", "hanako");
    fail("1.1.1.1", "hanako", 10);
    // ここまでの失敗は19回。接続元は残り31回
    for (let id = 0; id < 3; id++) fail("1.1.1.1", `user${id}`, 10);
    fail("1.1.1.1", "user3", 1);
    expect(limit.take("1.1.1.1", "user4")).toBe(false);
  });

  it("forget は、組とIDの記録を消す（復旧コードで本人と確認できた場合）", () => {
    const { limit, fail } = setup();
    for (let ip = 0; ip < 10; ip++) fail(`ip${ip}`, "hanako", 10);
    limit.forget("ip0", "hanako");
    fail("ip0", "hanako", 10);
  });
});
