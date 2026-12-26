import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { GroupFullError, joinGroupByToken } from "@/lib/invites";

const userIds: string[] = [];
const groupIds: string[] = [];

async function users(n: number) {
  const data = Array.from({ length: n }, () => ({
    id: randomUUID(),
    loginId: `lim_${randomUUID().slice(0, 14)}`,
    displayName: "u",
    passwordHash: "x",
  }));
  await prisma.user.createMany({ data });
  userIds.push(...data.map((u) => u.id));
  return data.map((u) => u.id);
}

async function group(memberIds: string[]) {
  const token = randomUUID();
  const { id } = await prisma.group.create({
    data: {
      name: "上限テスト",
      members: { create: memberIds.map((userId) => ({ userId })) },
      invites: { create: { token, createdBy: memberIds[0] } },
    },
  });
  groupIds.push(id);
  return { id, token };
}

const count = (groupId: string) => prisma.groupMember.count({ where: { groupId } });

afterAll(async () => {
  const where = { groupId: { in: groupIds } };
  await prisma.inviteToken.deleteMany({ where });
  await prisma.groupMember.deleteMany({ where });
  await prisma.group.deleteMany({ where: { id: { in: groupIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
});

// 008 FR-031
describe("group size limit", () => {
  it("allows 50 members, refuses the 51st and accepts existing members", async () => {
    const ids = await users(51);
    const { id, token } = await group(ids.slice(0, 49));

    await joinGroupByToken(ids[49], token);
    await expect(joinGroupByToken(ids[50], token)).rejects.toThrow(GroupFullError);
    await expect(joinGroupByToken(ids[0], token)).resolves.toBe(id);
    await expect(count(id)).resolves.toBe(50);
  });

  it("stays within the limit when people join at the same time", async () => {
    const ids = await users(52);
    const { id, token } = await group(ids.slice(0, 49));

    const results = await Promise.allSettled(ids.slice(49).map((u) => joinGroupByToken(u, token)));

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await expect(count(id)).resolves.toBe(50);
  });

  it("handles the same person opening the link twice at once", async () => {
    const [owner, joiner] = await users(2);
    const { id, token } = await group([owner]);

    await Promise.all([joinGroupByToken(joiner, token), joinGroupByToken(joiner, token)]);

    await expect(count(id)).resolves.toBe(2);
  });
});
