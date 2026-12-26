import { describe, expect, it } from "vitest";

import { generateRecoveryCode, hashRecoveryCode, matchesRecoveryCode } from "@/lib/recovery-code";

describe("recovery code", () => {
  it("is 16 unambiguous characters in groups of four", () => {
    const code = generateRecoveryCode();
    expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(generateRecoveryCode()).not.toBe(code);
  });

  it("ignores case, hyphens, spaces and look-alike characters", () => {
    const hash = hashRecoveryCode("0111-AAAA-BBBB-CCCC");
    expect(matchesRecoveryCode("  oIl1 aaaabbbbcccc ", hash)).toBe(true);
    expect(matchesRecoveryCode("0111-AAAA-BBBB-CCCD", hash)).toBe(false);
  });

  it("does not match when no code is stored", () => {
    expect(matchesRecoveryCode("0111-AAAA-BBBB-CCCC", null)).toBe(false);
  });
});
