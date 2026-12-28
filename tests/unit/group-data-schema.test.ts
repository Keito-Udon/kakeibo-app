import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";

// 005 US3: 後続の機能が使うデータの入れ物と既定値
describe("group data schema", () => {
  const userIds: string[] = [];
  const groupIds: string[] = [];

  async function makeUser() {
    const user = await prisma.user.create({
      data: { loginId: `schema-${randomUUID()}@example.com`, passwordHash: "x", displayName: "s" },
    });
    userIds.push(user.id);
    return user;
  }

  async function makeGroup() {
    const group = await prisma.group.create({ data: { name: "schema test group" } });
    groupIds.push(group.id);
    return group;
  }

  afterAll(async () => {
    await prisma.deposit.deleteMany({ where: { groupId: { in: groupIds } } });
    await prisma.expenseRecord.deleteMany({ where: { groupId: { in: groupIds } } });
    await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  });

  it("uses the budget by default and leaves new user fields empty", async () => {
    const user = await makeUser();
    const group = await makeGroup();

    expect(group.useBudget).toBe(true);
    expect(user.deletedAt).toBeNull();
    expect(user.recoveryCodeHash).toBeNull();
  });

  it("treats an expense as paid from the shared wallet by default", async () => {
    const user = await makeUser();
    const group = await makeGroup();
    const expense = await prisma.expenseRecord.create({
      data: {
        groupId: group.id,
        amount: 100,
        title: "t",
        paidById: user.id,
        createdById: user.id,
        paymentMethod: "CASH",
        spentOn: "2026-12-01",
      },
    });

    expect(expense.fundSource).toBe("WALLET");
  });

  it("stores a deposit with an empty memo by default", async () => {
    const user = await makeUser();
    const group = await makeGroup();
    const { id } = await prisma.deposit.create({
      data: {
        groupId: group.id,
        amount: 16000,
        paidById: user.id,
        createdById: user.id,
        depositedOn: "2026-12-01",
      },
    });

    const saved = await prisma.deposit.findUniqueOrThrow({ where: { id } });
    expect(saved).toMatchObject({ amount: 16000, depositedOn: "2026-12-01", memo: "" });
  });

  it("keeps refresh token hashes unique and removes them with the user", async () => {
    const user = await makeUser();
    const tokenHash = randomUUID();
    // 鍵のない記録は、他のテストのログインで片付けられるので、1回で作る（028）
    const appSession = await prisma.appSession.create({
      data: {
        userId: user.id,
        sessionVersion: 0,
        accessTokenHash: randomUUID(),
        accessExpiresAt: new Date(Date.now() + 60_000),
        refreshTokens: {
          create: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 60_000) },
        },
      },
    });
    const data = {
      userId: user.id,
      sessionId: appSession.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
    };

    await expect(prisma.refreshToken.create({ data })).rejects.toThrow();
    await prisma.user.delete({ where: { id: user.id } });
    await expect(prisma.refreshToken.count({ where: { tokenHash } })).resolves.toBe(0);
  });
});
