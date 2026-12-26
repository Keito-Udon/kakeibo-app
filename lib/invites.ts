import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { assertActiveUser, getRole, lockGroup } from "@/lib/groups";
import { logger } from "@/lib/logger";

export class InviteNotFoundError extends Error {}
export class GroupFullError extends Error {}
export class InviteForbiddenError extends Error {}

export const MAX_MEMBERS = 50; // 008 FR-031

// 招待の画面に出す内容。使えないリンクは null（グループ名も出さない。011 FR-020）
export async function getInviteInfo(token: string, userId: string | null) {
  const invite = await prisma.inviteToken.findUnique({
    where: { token },
    include: { group: { select: { name: true, members: { select: { userId: true } } } } },
  });
  if (!invite || invite.revokedAt) return null;

  const { name, members } = invite.group;
  const isMember = members.some((m) => m.userId === userId);
  return {
    groupId: invite.groupId,
    groupName: name,
    isMember,
    isFull: !isMember && members.length >= MAX_MEMBERS,
  };
}

export async function joinGroupByToken(userId: string, token: string): Promise<string> {
  const invite = await prisma.inviteToken.findUnique({ where: { token } });

  // トークンが存在しない、または失効済みなら参加不可（Edge Cases）
  if (!invite || invite.revokedAt) {
    throw new InviteNotFoundError(`invite not found or revoked: ${token}`);
  }

  await prisma.$transaction(async (tx) => {
    await assertActiveUser(tx, userId);
    // グループを固定してから招待を読み直し、直前の除外をすり抜けないようにする（008 research.md #3）
    await lockGroup(tx, invite.groupId);
    const current = await tx.inviteToken.findUnique({ where: { token } });
    if (!current || current.revokedAt) {
      throw new InviteNotFoundError(`invite revoked or removed: ${token}`);
    }
    const members = await tx.groupMember.findMany({
      where: { groupId: invite.groupId },
      select: { userId: true },
    });
    if (members.length >= MAX_MEMBERS && !members.some((m) => m.userId === userId)) {
      throw new GroupFullError(`group is full: ${invite.groupId}`);
    }
    await tx.groupMember.upsert({
      where: { userId_groupId: { userId, groupId: invite.groupId } },
      update: {},
      create: { userId, groupId: invite.groupId },
    });
    // 既存の所属は残したまま、参加したグループを選択中にする（FR-026）
    await tx.user.update({ where: { id: userId }, data: { selectedGroupId: invite.groupId } });
  });

  logger.info("group.join", { groupId: invite.groupId, userId });

  return invite.groupId;
}

// 今の有効なリンク。なければ null（011 FR-012）
export async function getActiveInvite(userId: string, groupId: string) {
  if (!(await getRole(userId, groupId))) {
    throw new InviteForbiddenError("not a member");
  }
  const invite = await prisma.inviteToken.findFirst({ where: { groupId, revokedAt: null } });
  return invite?.token ?? null;
}

// グループを固定して、権限を確認してから変える。有効なリンクは常に1つまで（011 FR-011）
function changeInvite<T>(
  userId: string,
  groupId: string,
  adminOnly: boolean,
  run: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return prisma.$transaction(async (tx) => {
    await lockGroup(tx, groupId);
    const member = await tx.groupMember.findUnique({
      where: { userId_groupId: { userId, groupId } },
    });
    if (!member || (adminOnly && member.role !== "ADMIN")) {
      logger.info("invite.forbidden", { userId, groupId });
      throw new InviteForbiddenError("not allowed");
    }
    return run(tx);
  });
}

const revokeAll = (tx: Prisma.TransactionClient, groupId: string) =>
  tx.inviteToken.updateMany({ where: { groupId, revokedAt: null }, data: { revokedAt: new Date() } });

// 有効なリンクがあればそれを返し、なければ作る。reissue は管理者だけで、作り直す
export async function issueInvite(
  userId: string,
  groupId: string,
  { reissue = false }: { reissue?: boolean } = {},
) {
  return changeInvite(userId, groupId, reissue, async (tx) => {
    if (reissue) {
      await revokeAll(tx, groupId);
    } else {
      const current = await tx.inviteToken.findFirst({ where: { groupId, revokedAt: null } });
      if (current) return { token: current.token, created: false };
    }
    const token = randomUUID();
    await tx.inviteToken.create({ data: { token, groupId, createdBy: userId } });
    logger.info("invite.issue", { groupId, userId });
    return { token, created: true };
  });
}

export async function revokeInvite(userId: string, groupId: string) {
  await changeInvite(userId, groupId, true, async (tx) => {
    await revokeAll(tx, groupId);
    logger.info("invite.revoke", { groupId, userId });
  });
}
