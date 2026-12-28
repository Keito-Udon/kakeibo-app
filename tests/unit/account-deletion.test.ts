import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { deleteAccount, eraseAccount, getGroupsToBeDeleted } from "@/lib/account-deletion";
import { registerUser } from "@/lib/accounts";
import { prisma } from "@/lib/db";
import { createGroup } from "@/lib/groups";
import { InviteNotFoundError, joinGroupByToken } from "@/lib/invites";

const PASSWORD = "kakeibo-test-9x";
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
    // 鍵のない記録は、他のテストのログインで片付けられるので、1回で作る（028）
    await prisma.appSession.create({
      data: {
        userId,
        sessionVersion: 0,
        accessTokenHash: randomUUID(),
        accessExpiresAt: new Date(Date.now() + 60_000),
        refreshTokens: {
          create: { userId, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 60_000) },
        },
      },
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
    await expect(prisma.appSession.count({ where: { userId } })).resolves.toBe(0);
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

// 007 US3: 管理者の引き継ぎと、空のグループの削除
describe("deleteAccount and groups", () => {
  const day = (n: number) => new Date(Date.UTC(2026, 0, n));
  const roles = async (groupId: string) =>
    Object.fromEntries(
      (await prisma.groupMember.findMany({ where: { groupId } })).map((m) => [m.userId, m.role]),
    );

  it("makes the earliest member admin when the only admin leaves", async () => {
    const [admin, early, late] = [await register(), await register(), await register()];
    const groupId = await group([
      { userId: admin.userId, role: "ADMIN", joinedAt: day(1) },
      { userId: late.userId, joinedAt: day(3) },
      { userId: early.userId, joinedAt: day(2) },
    ]);

    await deleteAccount(admin.userId, PASSWORD);

    await expect(roles(groupId)).resolves.toEqual({ [early.userId]: "ADMIN", [late.userId]: "MEMBER" });
  });

  it("keeps roles when another admin remains", async () => {
    const [a, b, c] = [await register(), await register(), await register()];
    const groupId = await group([
      { userId: a.userId, role: "ADMIN", joinedAt: day(1) },
      { userId: b.userId, joinedAt: day(2) },
      { userId: c.userId, role: "ADMIN", joinedAt: day(3) },
    ]);

    await deleteAccount(a.userId, PASSWORD);

    await expect(roles(groupId)).resolves.toEqual({ [b.userId]: "MEMBER", [c.userId]: "ADMIN" });
  });

  it("deletes a group with no other members, with all its data", async () => {
    const { userId } = await register();
    const groupId = await group([{ userId, role: "ADMIN" }]);
    const by = { groupId, createdById: userId, paidById: userId };
    await prisma.expenseRecord.create({
      data: { ...by, amount: 1, title: "a", paymentMethod: "CASH", spentOn: "2026-01-01" },
    });
    await prisma.deposit.create({ data: { ...by, amount: 1, depositedOn: "2026-01-01" } });
    await prisma.monthlyBudget.create({
      data: { groupId, yearMonth: "2026-01", amount: 1, updatedById: userId },
    });
    await prisma.inviteToken.create({ data: { groupId, createdBy: userId, token: randomUUID() } });

    await expect(getGroupsToBeDeleted(userId)).resolves.toEqual([{ id: groupId, name: "削除テスト" }]);
    await deleteAccount(userId, PASSWORD);

    await expect(prisma.group.count({ where: { id: groupId } })).resolves.toBe(0);
    await expect(prisma.expenseRecord.count({ where: { groupId } })).resolves.toBe(0);
    await expect(prisma.inviteToken.count({ where: { groupId } })).resolves.toBe(0);
  });

  it("keeps an admin when two admins delete at the same time", async () => {
    const [a, b, c] = [await register(), await register(), await register()];
    const groupId = await group([
      { userId: a.userId, role: "ADMIN", joinedAt: day(1) },
      { userId: b.userId, role: "ADMIN", joinedAt: day(2) },
      { userId: c.userId, joinedAt: day(3) },
    ]);

    await Promise.all([deleteAccount(a.userId, PASSWORD), deleteAccount(b.userId, PASSWORD)]);

    await expect(roles(groupId)).resolves.toEqual({ [c.userId]: "ADMIN" });
  });

  it("stays consistent when someone joins while the last member deletes", async () => {
    for (let i = 0; i < 5; i++) {
      const [last, joiner] = [await register(), await register()];
      const groupId = await group([{ userId: last.userId, role: "ADMIN" }]);
      const token = randomUUID();
      await prisma.inviteToken.create({ data: { groupId, createdBy: last.userId, token } });

      const [, joined] = await Promise.allSettled([
        deleteAccount(last.userId, PASSWORD),
        joinGroupByToken(joiner.userId, token),
      ]);

      if (joined.status === "fulfilled") {
        await expect(roles(groupId)).resolves.toEqual({ [joiner.userId]: "ADMIN" });
      } else {
        expect(joined.reason).toBeInstanceOf(InviteNotFoundError);
        await expect(prisma.group.count({ where: { id: groupId } })).resolves.toBe(0);
      }
    }
    // パスワードの計算を含む処理を5回繰り返すので、全テストの同時実行では5秒を超えることがある
  }, 20_000);

  it("does not let a deleted user join or create a group", async () => {
    const [owner, gone] = [await register(), await register()];
    const groupId = await group([{ userId: owner.userId, role: "ADMIN" }]);
    const token = randomUUID();
    await prisma.inviteToken.create({ data: { groupId, createdBy: owner.userId, token } });
    await deleteAccount(gone.userId, PASSWORD);

    await expect(joinGroupByToken(gone.userId, token)).rejects.toThrow();
    await expect(createGroup(gone.userId, "復活")).rejects.toThrow();
    await expect(prisma.groupMember.count({ where: { userId: gone.userId } })).resolves.toBe(0);
  });
});

// 031: 復元した後に、削除をやり直す
describe("eraseAccount", () => {
  it("パスワードなしで同じ削除をし、繰り返しても、いない利用者でも何もしない", async () => {
    const { userId } = await register();
    await eraseAccount(userId);
    const erased = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(erased).toMatchObject({ loginId: `deleted:${userId}`, passwordHash: "" });

    await eraseAccount(userId);
    await expect(prisma.user.findUniqueOrThrow({ where: { id: userId } })).resolves.toEqual(erased);
    await expect(eraseAccount("no-such-user")).resolves.toBeUndefined();
  });
});
