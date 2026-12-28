import type { Prisma } from "@prisma/client";

import { currentYearMonthJst } from "@/lib/date";
import { prisma } from "@/lib/db";
import { deleteGroupData } from "@/lib/group-data";
import { lockGroup } from "@/lib/groups";
import { logger } from "@/lib/logger";

// 画面にそのまま表示する理由を持つ、断りのエラー
export class MemberError extends Error {}

export async function listMembers(groupId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { groupId },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    include: { user: { select: { displayName: true } } },
  });
  return memberships.map((m) => ({
    userId: m.userId,
    displayName: m.user.displayName,
    role: m.role,
  }));
}

// 人数や管理者の数の確認と変更は、グループの行を固定して順番に行う（008 research.md #1）
function withLockedGroup<T>(groupId: string, run: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    await lockGroup(tx, groupId);
    return run(tx);
  });
}

// 自分で退出する（008 FR-002〜004）。すでに抜けていれば何もしない
export async function leaveGroup(
  userId: string,
  groupId: string,
  { confirmDelete = false }: { confirmDelete?: boolean } = {},
) {
  await withLockedGroup(groupId, async (tx) => {
    const members = await tx.groupMember.findMany({ where: { groupId } });
    const self = members.find((m) => m.userId === userId);
    if (!self) return;
    const others = members.filter((m) => m.userId !== userId);

    if (others.length === 0) {
      if (!confirmDelete) {
        throw new MemberError(
          "最後のメンバーが退出すると、グループは記録ごと削除されます。もう一度お試しください",
        );
      }
      await deleteGroupData(tx, groupId);
    } else {
      if (self.role === "ADMIN" && !others.some((m) => m.role === "ADMIN")) {
        throw new MemberError("先に他の管理者を指定してください");
      }
      await tx.groupMember.delete({ where: { id: self.id } });
    }
    logger.info("member.leave", { userId, groupId, groupDeleted: others.length === 0 ? 1 : 0 });
  });
}

// 操作する人が管理者であることを確認して、グループのメンバーを返す（008 FR-013）
async function membersForAdmin(tx: Prisma.TransactionClient, actorId: string, groupId: string) {
  const members = await tx.groupMember.findMany({ where: { groupId } });
  if (!members.some((m) => m.userId === actorId && m.role === "ADMIN")) {
    logger.info("member.forbidden", { userId: actorId, groupId });
    throw new MemberError("この操作は管理者だけができます");
  }
  return members;
}

// 管理者にする・一般に戻す（008 FR-010, FR-011）。対象がもういなければ何もしない
export async function setRole(
  actorId: string,
  groupId: string,
  targetId: string,
  role: "ADMIN" | "MEMBER",
) {
  await withLockedGroup(groupId, async (tx) => {
    const members = await membersForAdmin(tx, actorId, groupId);
    const target = members.find((m) => m.userId === targetId);
    if (!target || target.role === role) return;
    // 自分は一般にできない（027 FR-003）。操作する人は管理者のまま残るので、管理者は1人以上になる
    if (role === "MEMBER" && targetId === actorId) {
      throw new MemberError("自分は一般にできません。他の管理者に依頼してください");
    }
    await tx.groupMember.update({ where: { id: target.id }, data: { role } });
    logger.info("member.role", { userId: actorId, targetId, groupId, role });
  });
}

// 除外する（008 FR-012, FR-023）。招待リンクを無効にした場合は true
export async function removeMember(actorId: string, groupId: string, targetId: string) {
  return withLockedGroup(groupId, async (tx) => {
    const members = await membersForAdmin(tx, actorId, groupId);
    if (targetId === actorId) {
      throw new MemberError("自分は除外できません。「このグループから退出」を使ってください");
    }
    const target = members.find((m) => m.userId === targetId);
    if (!target) return false;

    await tx.groupMember.delete({ where: { id: target.id } });
    // 除外した人が、以前のリンクで戻れないようにする
    await tx.inviteToken.updateMany({
      where: { groupId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    logger.info("member.remove", { userId: actorId, targetId, groupId });
    return true;
  });
}

// 月の予算を使うかを切り替える（010 FR-002, FR-005〜007）
export async function setBudgetUse(
  actorId: string,
  groupId: string,
  useBudget: boolean,
  now: Date = new Date(),
) {
  await withLockedGroup(groupId, async (tx) => {
    await membersForAdmin(tx, actorId, groupId);
    const group = await tx.group.findUniqueOrThrow({ where: { id: groupId } });
    if (group.useBudget === useBudget) return;

    const month = currentYearMonthJst(now);
    if (!useBudget) {
      await tx.budgetPause.create({ data: { groupId, fromMonth: month } });
    } else {
      // 同じ月のうちに戻した場合は、やめたことをなかったことにする（research.md #2）
      await tx.budgetPause.deleteMany({ where: { groupId, toMonth: null, fromMonth: month } });
      await tx.budgetPause.updateMany({
        where: { groupId, toMonth: null },
        data: { toMonth: month },
      });
    }
    await tx.group.update({ where: { id: groupId }, data: { useBudget } });
    logger.info("group.budget_use", { userId: actorId, groupId, useBudget: useBudget ? 1 : 0 });
  });
}
