import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { leaveGroup, listMembers, MemberError } from "@/lib/members";

const userIds: string[] = [];
const groupIds: string[] = [];
const day = (n: number) => new Date(Date.UTC(2026, 0, n));

async function user(displayName = "u") {
  const { id } = await prisma.user.create({
    data: { loginId: `mem_${randomUUID().slice(0, 12)}`, displayName, passwordHash: "x" },
  });
  userIds.push(id);
  return id;
}

// 先頭から参加した順。ADMIN を指定した人だけが管理者
async function group(members: [string, ("ADMIN" | "MEMBER")?][]) {
  const { id } = await prisma.group.create({
    data: {
      name: "管理テスト",
      members: {
        create: members.map(([userId, role], i) => ({ userId, role, joinedAt: day(i + 1) })),
      },
    },
  });
  groupIds.push(id);
  return id;
}

const roles = async (groupId: string) =>
  Object.fromEntries((await listMembers(groupId)).map((m) => [m.userId, m.role]));

afterAll(async () => {
  const where = { groupId: { in: groupIds } };
  await prisma.expenseRecord.deleteMany({ where });
  await prisma.inviteToken.deleteMany({ where });
  await prisma.groupMember.deleteMany({ where });
  await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
});

// 008 US1
describe("listMembers and leaveGroup", () => {
  it("lists members in joining order with their roles", async () => {
    const [a, b] = [await user("A"), await user("B")];
    const groupId = await group([[a, "ADMIN"], [b]]);

    await expect(listMembers(groupId)).resolves.toEqual([
      { userId: a, displayName: "A", role: "ADMIN" },
      { userId: b, displayName: "B", role: "MEMBER" },
    ]);
  });

  it("removes the membership and keeps the records", async () => {
    const [a, b] = [await user(), await user()];
    const groupId = await group([[a, "ADMIN"], [b]]);
    await prisma.expenseRecord.create({
      data: {
        groupId, createdById: b, paidById: b, amount: 100, title: "t",
        paymentMethod: "CASH", spentOn: "2026-01-01",
      },
    });

    await leaveGroup(b, groupId);

    await expect(roles(groupId)).resolves.toEqual({ [a]: "ADMIN" });
    await expect(prisma.expenseRecord.count({ where: { groupId } })).resolves.toBe(1);
  });

  it("does not let the only admin leave while others remain", async () => {
    const [a, b] = [await user(), await user()];
    const groupId = await group([[a, "ADMIN"], [b]]);

    await expect(leaveGroup(a, groupId)).rejects.toThrow(MemberError);
    await expect(roles(groupId)).resolves.toEqual({ [a]: "ADMIN", [b]: "MEMBER" });
  });

  it("deletes the group with the last member only after confirmation", async () => {
    const a = await user();
    const groupId = await group([[a, "ADMIN"]]);

    await expect(leaveGroup(a, groupId)).rejects.toThrow(MemberError);
    await leaveGroup(a, groupId, { confirmDelete: true });

    await expect(prisma.group.count({ where: { id: groupId } })).resolves.toBe(0);
  });

  it("keeps an admin when two admins leave at the same time", async () => {
    const [a, b, c] = [await user(), await user(), await user()];
    const groupId = await group([[a, "ADMIN"], [b, "ADMIN"], [c]]);

    const results = await Promise.allSettled([leaveGroup(a, groupId), leaveGroup(b, groupId)]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(Object.values(await roles(groupId))).toContain("ADMIN");
  });
});
