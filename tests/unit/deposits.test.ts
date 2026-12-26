import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { getBalance, listDeposits } from "@/lib/deposits";
import { depositInputSchema } from "@/lib/validation/deposit";

// 009 US1
describe("depositInputSchema", () => {
  const valid = { amount: 1000, paidById: "u", depositedOn: "2026-01-01" };
  const ok = (over: object) => depositInputSchema.safeParse({ ...valid, ...over }).success;

  it("accepts 1 to 100,000,000 yen and defaults the memo", () => {
    expect(depositInputSchema.parse(valid).memo).toBe("");
    expect(ok({ amount: 1 })).toBe(true);
    expect(ok({ amount: 100_000_000 })).toBe(true);
    for (const amount of [0, -1, 1.5, 100_000_001]) expect(ok({ amount })).toBe(false);
  });

  it("checks the memo length and the date", () => {
    expect(ok({ memo: "あ".repeat(200) })).toBe(true);
    expect(ok({ memo: "あ".repeat(201) })).toBe(false);
    expect(ok({ depositedOn: "2026-02-30" })).toBe(false);
  });
});

describe("getBalance and listDeposits", () => {
  let userId: string;
  const groupIds: string[] = [];

  async function group() {
    userId ??= (
      await prisma.user.create({
        data: { loginId: `dep_${randomUUID().slice(0, 12)}`, displayName: "u", passwordHash: "x" },
      })
    ).id;
    const { id } = await prisma.group.create({ data: { name: "入金テスト" } });
    groupIds.push(id);
    return id;
  }
  const deposit = (groupId: string, amount: number, depositedOn = "2026-01-10") =>
    prisma.deposit.create({
      data: { groupId, amount, depositedOn, paidById: userId, createdById: userId },
    });
  const expense = (groupId: string, amount: number, fundSource: "WALLET" | "PERSONAL") =>
    prisma.expenseRecord.create({
      data: {
        groupId, amount, fundSource, title: "t", spentOn: "2025-12-01",
        paymentMethod: "CASH", paidById: userId, createdById: userId,
      },
    });

  afterAll(async () => {
    const where = { groupId: { in: groupIds } };
    await prisma.deposit.deleteMany({ where });
    await prisma.expenseRecord.deleteMany({ where });
    await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  it("is null without deposits", async () => {
    const groupId = await group();
    await expense(groupId, 500, "WALLET");
    await expect(getBalance(groupId)).resolves.toBeNull();
  });

  it("subtracts wallet expenses of all periods, not personal ones, and can be negative", async () => {
    const groupId = await group();
    await expense(groupId, 3000, "WALLET");
    await expense(groupId, 9999, "PERSONAL");
    await deposit(groupId, 10000);
    await expect(getBalance(groupId)).resolves.toBe(7000);
    await expense(groupId, 8000, "WALLET");
    await expect(getBalance(groupId)).resolves.toBe(-1000);
  });

  it("lists newest dates first", async () => {
    const groupId = await group();
    await deposit(groupId, 1, "2026-01-01");
    await deposit(groupId, 2, "2026-03-01");
    await deposit(groupId, 3, "2026-02-01");
    expect((await listDeposits(groupId)).map((d) => d.amount)).toEqual([2, 3, 1]);
  });
});
