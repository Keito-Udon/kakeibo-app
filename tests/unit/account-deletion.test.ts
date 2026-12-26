import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { deleteAccount } from "@/lib/account-deletion";
import { registerUser } from "@/lib/accounts";
import { prisma } from "@/lib/db";

const PASSWORD = "password123";
const userIds: string[] = [];
const groupIds: string[] = [];

async function register(loginId = `del_${randomUUID().slice(0, 8)}`) {
  const { userId } = await registerUser({ loginId, password: PASSWORD, displayName: "消す人" });
  userIds.push(userId);
  return { loginId, userId };
}

async function group(members: { userId: string; role?: "ADMIN" | "MEMBER"; joinedAt?: Date }[]) {
  const created = await prisma.group.create({
    data: { name: "削除テスト", members: { create: members } },
  });
  groupIds.push(created.id);
  return created.id;
}

const find = (id: string) => prisma.user.findUniqueOrThrow({ where: { id } });

afterAll(async () => {
  const where = { groupId: { in: groupIds } };
  await prisma.expenseRecord.deleteMany({ where });
  await prisma.deposit.deleteMany({ where });
  await prisma.monthlyBudget.deleteMany({ where });
  await prisma.inviteToken.deleteMany({ where });
  await prisma.groupMember.deleteMany({ where });
  await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
});

// 007 US1
describe("deleteAccount", () => {
  it("changes nothing for a wrong password", async () => {
    const { userId } = await register();
    const before = await find(userId);

    await expect(deleteAccount(userId, "wrong-password")).resolves.toBe(false);
    await expect(find(userId)).resolves.toEqual(before);
  });

  it("erases personal data and memberships", async () => {
    const { userId, loginId } = await register();
    const other = await register();
    const groupId = await group([{ userId, role: "ADMIN" }, { userId: other.userId, role: "ADMIN" }]);
    await prisma.user.update({ where: { id: userId }, data: { selectedGroupId: groupId } });
    await prisma.refreshToken.create({
      data: { userId, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 60_000) },
    });
    const before = await find(userId);

    await expect(deleteAccount(userId, PASSWORD)).resolves.toBe(true);

    const after = await find(userId);
    expect(after).toMatchObject({
      loginId: `deleted:${userId}`,
      displayName: "退会したユーザー",
      passwordHash: "",
      recoveryCodeHash: null,
      selectedGroupId: null,
      sessionVersion: before.sessionVersion + 1,
    });
    expect(after.deletedAt).not.toBeNull();
    await expect(prisma.refreshToken.count({ where: { userId } })).resolves.toBe(0);
    await expect(prisma.groupMember.count({ where: { userId } })).resolves.toBe(0);
    // 同じログインIDで登録できる
    await expect(register(loginId)).resolves.toBeDefined();
  });

  it("applies only once when sent twice", async () => {
    const { userId } = await register();
    const before = await find(userId);

    await Promise.all([deleteAccount(userId, PASSWORD), deleteAccount(userId, PASSWORD)]);

    expect((await find(userId)).sessionVersion).toBe(before.sessionVersion + 1);
  });
});
