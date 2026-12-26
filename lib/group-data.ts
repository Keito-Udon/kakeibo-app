import type { Prisma } from "@prisma/client";

// グループを、支出・入金・予算・招待リンク・所属ごと削除する
export async function deleteGroupData(tx: Prisma.TransactionClient, groupId: string) {
  const where = { groupId };
  await tx.expenseRecord.deleteMany({ where });
  await tx.deposit.deleteMany({ where });
  await tx.monthlyBudget.deleteMany({ where });
  await tx.inviteToken.deleteMany({ where });
  await tx.groupMember.deleteMany({ where });
  await tx.group.delete({ where: { id: groupId } });
}
