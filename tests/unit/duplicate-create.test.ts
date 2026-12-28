import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { createDeposit } from "@/lib/api/deposits";
import { createExpense } from "@/lib/api/expenses";
import { createGroupOperation } from "@/lib/api/groups";
import { prisma } from "@/lib/db";
import { newRequestId } from "@/lib/request-id";

// 030 FR-003、contracts/api.md
const userIds: string[] = [];
const groupIds: string[] = [];

async function createUser() {
  const user = await prisma.user.create({
    data: {
      loginId: `dup_${randomUUID().slice(0, 12)}`,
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

// 管理者と、もう1人がいるグループ
async function setup() {
  const [userId, otherId] = [await createUser(), await createUser()];
  const { data } = await createGroupOperation({ request: post({ name: "家" }), userId, params: {} });
  const { groupId } = data as { groupId: string };
  groupIds.push(groupId);
  await prisma.groupMember.create({ data: { userId: otherId, groupId } });
  return { userId, otherId, groupId };
}

const kinds = [
  {
    name: "支出",
    create: createExpense,
    body: (userId: string) => ({
      amount: 100,
      title: "米",
      paidById: userId,
      paymentMethod: "CASH",
      spentOn: "2026-12-01",
    }),
    list: (groupId: string) => prisma.expenseRecord.findMany({ where: { groupId } }),
  },
  {
    name: "入金",
    create: createDeposit,
    body: (userId: string) => ({ amount: 100, paidById: userId, depositedOn: "2026-12-01" }),
    list: (groupId: string) => prisma.deposit.findMany({ where: { groupId } }),
  },
];

afterAll(async () => {
  const where = { groupId: { in: groupIds } };
  await prisma.expenseRecord.deleteMany({ where });
  await prisma.deposit.deleteMany({ where });
  await prisma.groupMember.deleteMany({ where });
  await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

describe.each(kinds)("$nameの送り直し", ({ create, body, list }) => {
  const send = (userId: string, groupId: string, extra: object = {}) =>
    create({ request: post({ ...body(userId), ...extra }), userId, params: { groupId } });

  it("同じ番号は1件で、内容は後のもの", async () => {
    const { userId, groupId } = await setup();
    const requestId = newRequestId();
    const first = await send(userId, groupId, { requestId });
    const second = await send(userId, groupId, { requestId, amount: 250 });

    expect(second.status).toBe(201);
    expect(second.data).toMatchObject({ id: (first.data as { id: string }).id, amount: 250 });
    await expect(list(groupId)).resolves.toMatchObject([{ amount: 250 }]);
  });

  it("同時に2回届いても1件", async () => {
    const { userId, groupId } = await setup();
    const requestId = newRequestId();
    await Promise.all([send(userId, groupId, { requestId }), send(userId, groupId, { requestId })]);
    await expect(list(groupId)).resolves.toHaveLength(1);
  });

  it("番号がない、番号が違う、人が違う場合は別の記録", async () => {
    const { userId, otherId, groupId } = await setup();
    const requestId = newRequestId();
    await send(userId, groupId);
    await send(userId, groupId);
    await send(userId, groupId, { requestId });
    await send(userId, groupId, { requestId: newRequestId() });
    await send(otherId, groupId, { requestId });
    await expect(list(groupId)).resolves.toHaveLength(5);
  });

  it("形の違う番号は断る", async () => {
    const { userId, groupId } = await setup();
    await expect(send(userId, groupId, { requestId: "short" })).rejects.toMatchObject({
      status: 400,
    });
  });
});
