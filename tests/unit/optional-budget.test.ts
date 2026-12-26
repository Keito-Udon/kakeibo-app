import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { computeMonthSummary, needsBudgetDecision } from "@/lib/budget";
import { prisma } from "@/lib/db";
import { getBalance } from "@/lib/deposits";
import { createGroup } from "@/lib/groups";
import { MemberError, setBudgetUse } from "@/lib/members";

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

// 010 US2: 後から切り替える
describe("computeMonthSummary with unused periods", () => {
  const budgets = [
    { yearMonth: "2026-01", amount: 10000 },
    { yearMonth: "2026-06", amount: 5000 },
  ];
  const totals = { "2026-01": 4000, "2026-04": 9000, "2026-06": 1000 };
  const pauses = [{ fromMonth: "2026-03", toMonth: "2026-06" }];
  const at = (month: string) => computeMonthSummary(budgets, totals, month, pauses);

  it("keeps earlier months, hides unused months and restarts with no carryover", () => {
    expect(at("2026-02").remaining).toBe(16000);
    expect(at("2026-04")).toEqual({ budget: null, spent: 9000, remaining: null });
    expect(at("2026-06").budget).toEqual({ setAmount: 5000, carryover: 0, total: 5000 });
    expect(at("2026-07").remaining).toBe(9000);
  });

  it("has no budget after restarting until one is set again", () => {
    const summary = computeMonthSummary(budgets.slice(0, 1), totals, "2026-07", pauses);
    expect(summary.budget).toBeNull();
  });
});

describe("setBudgetUse", () => {
  const at = (month: string) => new Date(`${month}-15T00:00:00Z`);

  it("does nothing to the periods when restored within the same month", async () => {
    const { group, userId } = await make();

    await setBudgetUse(userId, group.id, false, at("2026-04"));
    await setBudgetUse(userId, group.id, true, at("2026-04"));

    await expect(pauses(group.id)).resolves.toEqual([]);
  });

  it("closes the period in a later month and asks for a new budget", async () => {
    const { group, userId } = await make();
    await prisma.monthlyBudget.create({
      data: { groupId: group.id, yearMonth: "2026-04", amount: 1, updatedById: userId },
    });

    await setBudgetUse(userId, group.id, false, at("2026-05"));
    await setBudgetUse(userId, group.id, false, at("2026-05"));
    await setBudgetUse(userId, group.id, true, at("2026-08"));

    await expect(pauses(group.id)).resolves.toEqual([{ fromMonth: "2026-05", toMonth: "2026-08" }]);
    const updated = await prisma.group.findUniqueOrThrow({ where: { id: group.id } });
    await expect(needsBudgetDecision(updated)).resolves.toBe(true);
    await expect(prisma.monthlyBudget.count({ where: { groupId: group.id } })).resolves.toBe(1);
  });

  it("is refused for non-admins", async () => {
    const { group } = await make();
    const other = await user();
    await prisma.groupMember.create({ data: { groupId: group.id, userId: other } });

    await expect(setBudgetUse(other, group.id, false)).rejects.toThrow(MemberError);
  });
});
