import { notFound, redirect } from "next/navigation";

import { DepositForm } from "@/components/deposit-form";
import { requireBudgetedGroup } from "@/lib/active-group";
import { prisma } from "@/lib/db";
import { getGroupMembers, getRole } from "@/lib/groups";
import { canModifyRecord } from "@/lib/permissions";

export default async function EditDepositPage({
  params,
}: {
  params: Promise<{ depositId: string }>;
}) {
  const { depositId } = await params;
  const { group, userId } = await requireBudgetedGroup();

  const deposit = await prisma.deposit.findFirst({
    where: { id: depositId, groupId: group.id },
    include: { paidBy: { select: { id: true, displayName: true } } },
  });
  if (!deposit) {
    notFound();
  }
  const role = await getRole(userId, group.id);
  if (!role || !canModifyRecord(userId, role, deposit)) {
    redirect("/deposits");
  }
  const members = await getGroupMembers(group.id);
  // 入金した人が抜けていても、そのまま保存できるように候補に残す
  if (!members.some((m) => m.id === deposit.paidById)) {
    members.push(deposit.paidBy);
  }

  return (
    <DepositForm
      groupId={group.id}
      members={members}
      depositId={deposit.id}
      initial={{
        amount: deposit.amount,
        paidById: deposit.paidById,
        depositedOn: deposit.depositedOn,
        memo: deposit.memo,
      }}
    />
  );
}
