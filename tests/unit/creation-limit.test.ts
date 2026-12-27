import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { createDeposit } from "@/lib/api/deposits";
import { createExpense } from "@/lib/api/expenses";
import { createGroupOperation } from "@/lib/api/groups";
import { prisma } from "@/lib/db";

// 020 FR-005、research.md #6
const userIds: string[] = [];
const groupIds: string[] = [];

async function createUser() {
  const user = await prisma.user.create({
    data: {
      loginId: `lim_${randomUUID().slice(0, 12)}`,
      displayName: "a",
      passwordHash: "x",
      recoveryCodeHash: "x",
    },
  });
  userIds.push(user.id);
  return user.id;
}

const post = (body: unknown) =>
  new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) });

const createGroup = (userId: string, name: string) =>
  createGroupOperation({ request: post({ name }), userId, params: {} });

async function newGroup(userId: string) {
  const { data } = await createGroup(userId, "家");
  const { groupId } = data as { groupId: string };
  groupIds.push(groupId);
  return groupId;
}

const expense = (userId: string, groupId: string, amount = 1) =>
  createExpense({
    request: post({
      amount,
      title: "米",
      paidById: userId,
      paymentMethod: "CASH",
      spentOn: "2026-12-01",
    }),
    userId,
    params: { groupId },
  });

const deposit = (userId: string, groupId: string) =>
  createDeposit({
    request: post({ amount: 1, paidById: userId, depositedOn: "2026-12-01" }),
    userId,
    params: { groupId },
  });

const limited = { status: 429, code: "rate_limited" };

afterAll(async () => {
  const where = { groupId: { in: groupIds } };
  await prisma.expenseRecord.deleteMany({ where });
  await prisma.deposit.deleteMany({ where });
  await prisma.budgetPause.deleteMany({ where });
  await prisma.groupMember.deleteMany({ where });
  await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

describe("作成の回数の上限", () => {
  it("グループは利用者ごとに1日10個。失敗した入力は数えない", async () => {
    const userId = await createUser();
    for (let i = 0; i < 20; i++) await expect(createGroup(userId, "")).rejects.toThrow();
    for (let i = 0; i < 10; i++) await newGroup(userId);
    await expect(createGroup(userId, "家")).rejects.toMatchObject(limited);
    await expect(newGroup(await createUser())).resolves.toBeTruthy();
  });

  it("支出と入金は合わせて1時間に200件", async () => {
    const userId = await createUser();
    const groupId = await newGroup(userId);
    await expect(expense(userId, groupId, 0)).rejects.toThrow();
    for (let i = 0; i < 100; i++) await expense(userId, groupId);
    for (let i = 0; i < 100; i++) await deposit(userId, groupId);
    await expect(expense(userId, groupId)).rejects.toMatchObject(limited);
    await expect(deposit(userId, groupId)).rejects.toMatchObject(limited);
  }, 30_000);
});
