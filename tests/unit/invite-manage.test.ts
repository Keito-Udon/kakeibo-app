import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import {
  getActiveInvite,
  InviteForbiddenError,
  issueInvite,
  revokeInvite,
} from "@/lib/invites";

const userIds: string[] = [];
const groupIds: string[] = [];

async function user() {
  const { id } = await prisma.user.create({
    data: { loginId: `inv_${randomUUID().slice(0, 12)}`, displayName: "u", passwordHash: "x" },
  });
  userIds.push(id);
  return id;
}

async function setup() {
  const [admin, member, outsider] = [await user(), await user(), await user()];
  const { id } = await prisma.group.create({
    data: {
      name: "招待テスト",
      members: { create: [{ userId: admin, role: "ADMIN" }, { userId: member }] },
    },
  });
  groupIds.push(id);
  return { groupId: id, admin, member, outsider };
}

const active = (groupId: string) =>
  prisma.inviteToken.count({ where: { groupId, revokedAt: null } });

afterAll(async () => {
  const where = { groupId: { in: groupIds } };
  await prisma.inviteToken.deleteMany({ where });
  await prisma.groupMember.deleteMany({ where });
  await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
});

// 011 US2, US3
describe("managing invite links", () => {
  it("returns the current link instead of replacing it", async () => {
    const { groupId, member } = await setup();

    await expect(getActiveInvite(member, groupId)).resolves.toBeNull();
    const first = await issueInvite(member, groupId);
    const second = await issueInvite(member, groupId);

    expect(first.created).toBe(true);
    expect(second).toEqual({ token: first.token, created: false });
    await expect(getActiveInvite(member, groupId)).resolves.toBe(first.token);
  });

  it("keeps a single link when issued at the same time", async () => {
    const { groupId, admin, member } = await setup();

    await Promise.all([issueInvite(admin, groupId), issueInvite(member, groupId)]);

    await expect(active(groupId)).resolves.toBe(1);
  });

  it("lets only admins replace or revoke the link", async () => {
    const { groupId, admin, member } = await setup();
    const { token } = await issueInvite(member, groupId);

    await expect(issueInvite(member, groupId, { reissue: true })).rejects.toThrow(
      InviteForbiddenError,
    );
    await expect(revokeInvite(member, groupId)).rejects.toThrow(InviteForbiddenError);

    const replaced = await issueInvite(admin, groupId, { reissue: true });
    expect(replaced.token).not.toBe(token);
    await expect(active(groupId)).resolves.toBe(1);

    await revokeInvite(admin, groupId);
    await expect(active(groupId)).resolves.toBe(0);
  });

  it("refuses people who are not members", async () => {
    const { groupId, outsider } = await setup();

    await expect(getActiveInvite(outsider, groupId)).rejects.toThrow(InviteForbiddenError);
    await expect(issueInvite(outsider, groupId)).rejects.toThrow(InviteForbiddenError);
  });
});
