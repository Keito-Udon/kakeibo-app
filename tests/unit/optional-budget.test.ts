import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { needsBudgetDecision } from "@/lib/budget";
import { prisma } from "@/lib/db";
import { getBalance } from "@/lib/deposits";
import { createGroup } from "@/lib/groups";

const userIds: string[] = [];
const groupIds: string[] = [];
// 2026年4月（日本時間）
const APRIL = new Date("2026-04-15T00:00:00Z");

async function user() {
  const { id } = await prisma.user.create({
    data: { loginId: `opt_${randomUUID().slice(0, 12)}`, displayName: "u", passwordHash: "x" },
  });
  userIds.push(id);
  return id;
}

async function make(useBudget?: boolean) {
  const userId = await user();
  const group = await createGroup(userId, "予算テスト", { useBudget, now: APRIL });
  groupIds.push(group.id);
  return { group, userId };
}

const pauses = (groupId: string) =>
  prisma.budgetPause.findMany({
    where: { groupId },
    select: { fromMonth: true, toMonth: true },
    orderBy: { fromMonth: "asc" },
  });

afterAll(async () => {
  const where = { groupId: { in: groupIds } };
  await prisma.monthlyBudget.deleteMany({ where });
  await prisma.groupMember.deleteMany({ where });
  await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
});

// 010 US1
describe("creating a group with or without a budget", () => {
  it("uses a budget by default and asks for it", async () => {
    const { group } = await make();

    expect(group.useBudget).toBe(true);
    await expect(pauses(group.id)).resolves.toEqual([]);
    await expect(needsBudgetDecision(group)).resolves.toBe(true);
  });

  it("records the unused period and never asks without a budget", async () => {
    const { group } = await make(false);

    expect(group.useBudget).toBe(false);
    await expect(pauses(group.id)).resolves.toEqual([{ fromMonth: "2026-04", toMonth: null }]);
    await expect(needsBudgetDecision(group)).resolves.toBe(false);
  });

  it("returns a balance without deposits when asked to", async () => {
    const { group } = await make(false);

    await expect(getBalance(group.id)).resolves.toBeNull();
    await expect(getBalance(group.id, { always: true })).resolves.toBe(0);
  });
});
