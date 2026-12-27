import { describe, expect, it } from "vitest";

import { createRateLimiter } from "@/lib/rate-limit";

const MINUTE = 60_000;

describe("rate limiter", () => {
  function setup() {
    let now = 0;
    const limiter = createRateLimiter({ limit: 10, windowMs: 15 * MINUTE, now: () => now });
    return { limiter, advance: (ms: number) => (now += ms) };
  }

  it("allows 10 attempts and rejects the 11th, per key", () => {
    const { limiter } = setup();
    for (let i = 0; i < 10; i++) expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
    expect(limiter.take("b")).toBe(true);
  });

  it("allows attempts again 15 minutes after being blocked", () => {
    const { limiter, advance } = setup();
    for (let i = 0; i < 10; i++) limiter.take("a");
    advance(15 * MINUTE - 1);
    expect(limiter.take("a")).toBe(false);
    advance(1);
    expect(limiter.take("a")).toBe(true);
  });

  it("forgets the count after a success", () => {
    const { limiter } = setup();
    for (let i = 0; i < 9; i++) limiter.take("a");
    limiter.reset("a");
    for (let i = 0; i < 10; i++) expect(limiter.take("a")).toBe(true);
  });

  it("gives one attempt back without going below zero", () => {
    const { limiter } = setup();
    limiter.refund("a"); // 記録がなければ何もしない
    limiter.take("a");
    limiter.refund("a");
    limiter.refund("a");
    for (let i = 0; i < 10; i++) expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
    limiter.refund("a");
    expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
  });
});
