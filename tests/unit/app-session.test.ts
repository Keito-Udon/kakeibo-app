import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { deleteAccount } from "@/lib/account-deletion";
import { registerUser, resetPassword } from "@/lib/accounts";
import { authenticateAccess, issueSession, refreshSession, revokeSession } from "@/lib/app-session";
import { prisma } from "@/lib/db";

// 014 FR-002〜005、data-model.md
const userIds: string[] = [];
const PASSWORD = "kakeibo-test-9x";
const start = new Date("2026-12-26T00:00:00Z");
const after = (ms: number) => new Date(start.getTime() + ms);
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;

async function register() {
  const loginId = `app_${randomUUID().slice(0, 12)}`;
  const { userId, recoveryCode } = await registerUser({
    loginId,
    password: PASSWORD,
    displayName: "はなこ",
  });
  userIds.push(userId);
  return { userId, loginId, recoveryCode };
}

async function signedIn() {
  const user = await register();
  return { ...user, tokens: await issueSession(user.userId, 0, start) };
}

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

describe("発行と照合", () => {
  it("アクセス用は15分、更新用は30日使える", async () => {
    const { userId, tokens } = await signedIn();
    expect(tokens.accessExpiresAt).toEqual(after(15 * MINUTE));
    expect(tokens.refreshExpiresAt).toEqual(after(30 * DAY));
    await expect(authenticateAccess(tokens.accessToken, after(14 * MINUTE))).resolves.toBe(userId);
    await expect(authenticateAccess(tokens.accessToken, after(15 * MINUTE))).resolves.toBeNull();
    await expect(refreshSession(tokens.refreshToken, after(30 * DAY))).resolves.toBeNull();
  });

  it("鍵はそのまま保存しない", async () => {
    const { userId, tokens } = await signedIn();
    const sessions = await prisma.appSession.findMany({
      where: { userId },
      include: { refreshTokens: true },
    });
    const stored = JSON.stringify(sessions);
    expect(stored).not.toContain(tokens.accessToken);
    expect(stored).not.toContain(tokens.refreshToken);
  });
});

describe("更新", () => {
  it("新しい組を返し、古いアクセス用は使えなくなる。期限はその時点から30日", async () => {
    const { userId, tokens } = await signedIn();
    const next = await refreshSession(tokens.refreshToken, after(20 * DAY));
    expect(next?.refreshExpiresAt).toEqual(after(50 * DAY));
    await expect(authenticateAccess(tokens.accessToken, after(1 * MINUTE))).resolves.toBeNull();
    await expect(authenticateAccess(next!.accessToken, after(20 * DAY + MINUTE))).resolves.toBe(userId);
    await expect(refreshSession(next!.refreshToken, after(45 * DAY))).resolves.not.toBeNull();
  });

  it("使った直後のやり直しは受け付ける", async () => {
    const { tokens } = await signedIn();
    const lost = await refreshSession(tokens.refreshToken, after(MINUTE));
    const retry = await refreshSession(tokens.refreshToken, after(MINUTE + 59 * SECOND));
    expect(retry).not.toBeNull();
    // 同時に2回送った場合に備えて、先に返した組の更新用も使える
    await expect(refreshSession(lost!.refreshToken, after(3 * MINUTE))).resolves.not.toBeNull();
  });

  it("60秒を過ぎて再び使われたら、その端末を無効にする", async () => {
    const { userId, tokens } = await signedIn();
    const other = await issueSession(userId, 0, start);
    const next = await refreshSession(tokens.refreshToken, after(MINUTE));
    await expect(refreshSession(tokens.refreshToken, after(2 * MINUTE + SECOND))).resolves.toBeNull();
    await expect(authenticateAccess(next!.accessToken, after(3 * MINUTE))).resolves.toBeNull();
    await expect(refreshSession(next!.refreshToken, after(3 * MINUTE))).resolves.toBeNull();
    await expect(authenticateAccess(other.accessToken, after(3 * MINUTE))).resolves.toBe(userId);
  });
});

describe("失効", () => {
  it("ログアウトは、その端末だけに効く", async () => {
    const { userId, tokens } = await signedIn();
    const other = await issueSession(userId, 0, start);
    await revokeSession(tokens.refreshToken, after(MINUTE));
    await expect(authenticateAccess(tokens.accessToken, after(2 * MINUTE))).resolves.toBeNull();
    await expect(refreshSession(tokens.refreshToken, after(2 * MINUTE))).resolves.toBeNull();
    await expect(authenticateAccess(other.accessToken, after(2 * MINUTE))).resolves.toBe(userId);
  });

  it("パスワードの再設定で、すべての端末が使えなくなる", async () => {
    const { loginId, recoveryCode, tokens } = await signedIn();
    await resetPassword(loginId, recoveryCode, "newpassword123");
    await expect(authenticateAccess(tokens.accessToken, after(MINUTE))).resolves.toBeNull();
    await expect(refreshSession(tokens.refreshToken, after(MINUTE))).resolves.toBeNull();
  });

  it("アカウントを削除すると使えない", async () => {
    const { userId, tokens } = await signedIn();
    await deleteAccount(userId, PASSWORD);
    await expect(authenticateAccess(tokens.accessToken, after(MINUTE))).resolves.toBeNull();
    await expect(refreshSession(tokens.refreshToken, after(MINUTE))).resolves.toBeNull();
  });
});

// 020 FR-006、research.md #7
describe("期限切れの記録", () => {
  it("次のログインで消え、使える記録は残る", async () => {
    // 開発用DBの本物の記録を消さないように、過去の時刻で確かめる
    const past = (ms: number) => new Date(Date.UTC(2000, 0, 1) + ms);
    const old = await register();
    await issueSession(old.userId, 0, past(0));
    const other = await register();
    const alive = await issueSession(other.userId, 0, past(10 * DAY));

    await issueSession(old.userId, 0, past(31 * DAY));

    const count = (userId: string) => prisma.appSession.count({ where: { userId } });
    await expect(count(old.userId)).resolves.toBe(1);
    await expect(count(other.userId)).resolves.toBe(1);
    await expect(refreshSession(alive.refreshToken, past(31 * DAY))).resolves.not.toBeNull();
  });
});
