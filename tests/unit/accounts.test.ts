import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { registerUser, resetPassword } from "@/lib/accounts";
import { prisma } from "@/lib/db";

// 006 US2: 復旧コードでの再設定
describe("resetPassword", () => {
  const userIds: string[] = [];

  async function register() {
    const loginId = `acc_${randomUUID().slice(0, 8)}`;
    const result = await registerUser({ loginId, password: "kakeibo-test-9x", displayName: "a" });
    userIds.push(result.userId);
    return { loginId, ...result };
  }

  const find = (id: string) => prisma.user.findUniqueOrThrow({ where: { id } });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  });

  it("replaces the password and code and ends earlier sessions", async () => {
    const { loginId, userId, recoveryCode } = await register();
    const before = await find(userId);

    const newCode = await resetPassword(loginId, recoveryCode, "new-password-1");

    expect(newCode).not.toBeNull();
    expect(newCode).not.toBe(recoveryCode);
    const after = await find(userId);
    expect(after.passwordHash).not.toBe(before.passwordHash);
    expect(after.sessionVersion).toBe(before.sessionVersion + 1);
  });

  it("accepts a code only once, even when used at the same time", async () => {
    const { loginId, recoveryCode } = await register();

    const results = await Promise.all([
      resetPassword(loginId, recoveryCode, "new-password-1"),
      resetPassword(loginId, recoveryCode, "new-password-2"),
    ]);

    expect(results.filter((code) => code !== null)).toHaveLength(1);
    await expect(resetPassword(loginId, recoveryCode, "new-password-3")).resolves.toBeNull();
  });

  it("returns null for a wrong code or an unknown login ID", async () => {
    const { loginId, recoveryCode } = await register();

    await expect(resetPassword(loginId, "0000-0000-0000-0000", "new-password-1")).resolves.toBeNull();
    await expect(resetPassword("nobody_here", recoveryCode, "new-password-1")).resolves.toBeNull();
  });
});
