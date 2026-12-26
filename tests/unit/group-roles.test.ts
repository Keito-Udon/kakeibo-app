import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { createGroup } from "@/lib/groups";
import { joinGroupByToken } from "@/lib/invites";

// 005 US2: グループの作成者が管理者になる
describe("group roles", () => {
  const userIds: string[] = [];
  const groupIds: string[] = [];

  async function makeUser() {
    const user = await prisma.user.create({
      data: { loginId: `role-${randomUUID()}@example.com`, passwordHash: "x", displayName: "role" },
    });
    userIds.push(user.id);
    return user;
  }

  async function makeGroup(ownerId: string) {
    const group = await createGroup(ownerId, "role test group");
    groupIds.push(group.id);
    return group;
  }

  async function invite(groupId: string, createdBy: string) {
    const token = randomUUID();
    await prisma.inviteToken.create({ data: { token, groupId, createdBy } });
    return token;
  }

  async function roleOf(userId: string, groupId: string) {
    const membership = await prisma.groupMember.findUniqueOrThrow({
      where: { userId_groupId: { userId, groupId } },
    });
    return membership.role;
  }

  afterAll(async () => {
    await prisma.inviteToken.deleteMany({ where: { groupId: { in: groupIds } } });
    await prisma.groupMember.deleteMany({ where: { groupId: { in: groupIds } } });
    await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  });

  it("makes the creator an admin and selects the new group", async () => {
    const owner = await makeUser();
    const group = await makeGroup(owner.id);

    await expect(roleOf(owner.id, group.id)).resolves.toBe("ADMIN");
    const saved = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
    expect(saved.selectedGroupId).toBe(group.id);
  });

  it("adds an invited user as a regular member", async () => {
    const owner = await makeUser();
    const guest = await makeUser();
    const group = await makeGroup(owner.id);

    await joinGroupByToken(guest.id, await invite(group.id, owner.id));

    await expect(roleOf(guest.id, group.id)).resolves.toBe("MEMBER");
  });

  it("keeps the admin role when the admin opens their own invite link", async () => {
    const owner = await makeUser();
    const group = await makeGroup(owner.id);

    await joinGroupByToken(owner.id, await invite(group.id, owner.id));

    await expect(roleOf(owner.id, group.id)).resolves.toBe("ADMIN");
  });
});
