import type { Group, Prisma } from "@prisma/client";

import { currentYearMonthJst } from "@/lib/date";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";

export class NotGroupMemberError extends Error {}

export async function isGroupMember(userId: string, groupId: string): Promise<boolean> {
  const membership = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId, groupId } },
  });
  return membership !== null;
}

// アカウントの削除と同時に届いた要求で、所属が復活しないようにする（007 research.md #2）。
// 利用者の行を固定するので、所属を増やす操作と同じトランザクションで呼ぶ
export async function assertActiveUser(tx: Prisma.TransactionClient, userId: string) {
  const rows = await tx.$queryRaw<unknown[]>`
    SELECT id FROM "User" WHERE id = ${userId} AND "deletedAt" IS NULL FOR NO KEY UPDATE`;
  if (rows.length === 0) {
    throw new Error(`user ${userId} is deleted`);
  }
}

// グループの行を固定する。消えていれば false
export async function lockGroup(tx: Prisma.TransactionClient, groupId: string) {
  const rows = await tx.$queryRaw<unknown[]>`
    SELECT id FROM "Group" WHERE id = ${groupId} FOR UPDATE`;
  return rows.length > 0;
}

// 所属していなければ null
export async function getRole(userId: string, groupId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId, groupId } },
  });
  return membership?.role ?? null;
}

// グループを作る。作成者は管理者になり（005 FR-012）、作ったグループが選択中になる（FR-026）
export async function createGroup(
  userId: string,
  name: string,
  { useBudget = true, now = new Date() }: { useBudget?: boolean; now?: Date } = {},
): Promise<Group> {
  const group = await prisma.$transaction(async (tx) => {
    await assertActiveUser(tx, userId);
    const created = await tx.group.create({
      data: {
        name,
        useBudget,
        members: { create: { userId, role: "ADMIN" } },
        // 使わない場合は、今月から使っていない期間とする（010）
        budgetPauses: useBudget ? undefined : { create: { fromMonth: currentYearMonthJst(now) } },
      },
    });
    await tx.user.update({ where: { id: userId }, data: { selectedGroupId: created.id } });
    return created;
  });
  logger.info("group.create", { groupId: group.id, userId });
  return group;
}

// グループ切り替え（FR-027）。所属していないグループは選べない
export async function selectGroup(userId: string, groupId: string): Promise<void> {
  if (!(await isGroupMember(userId, groupId))) {
    throw new NotGroupMemberError(`user ${userId} is not a member of group ${groupId}`);
  }
  await prisma.user.update({ where: { id: userId }, data: { selectedGroupId: groupId } });
  logger.info("group.select", { userId, groupId });
}

export async function getUserGroups(userId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    include: { group: { select: { id: true, name: true } } },
  });
  return memberships.map((m) => m.group);
}

// 支払者の選択肢（FR-017: 支払者はグループのメンバー）
export async function getGroupMembers(groupId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { groupId },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    include: { user: { select: { id: true, displayName: true } } },
  });
  return memberships.map((m) => m.user);
}

// 選択中のグループを返す（FR-028）。未選択、または所属していないグループを指している場合は、
// 最初に参加したグループを選び直して保存する（data-model.md「User（変更）」）。
export async function resolveSelectedGroup(userId: string): Promise<Group | null> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { selectedGroupId: true },
  });

  if (user.selectedGroupId) {
    const membership = await prisma.groupMember.findUnique({
      where: { userId_groupId: { userId, groupId: user.selectedGroupId } },
      include: { group: true },
    });
    if (membership) return membership.group;
  }

  const earliest = await prisma.groupMember.findFirst({
    where: { userId },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    include: { group: true },
  });
  const selectedGroupId = earliest?.groupId ?? null;
  if (selectedGroupId !== user.selectedGroupId) {
    await prisma.user.update({ where: { id: userId }, data: { selectedGroupId } });
  }
  return earliest?.group ?? null;
}
