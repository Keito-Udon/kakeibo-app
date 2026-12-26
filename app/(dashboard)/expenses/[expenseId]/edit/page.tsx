import { notFound, redirect } from "next/navigation";

import { ExpenseForm } from "@/components/expense-form";
import { requireBudgetedGroup } from "@/lib/active-group";
import { prisma } from "@/lib/db";
import { getGroupMembers, getRole } from "@/lib/groups";
import { canModifyRecord } from "@/lib/permissions";

// 支出編集画面。全項目（支出日を含む）を変更できる（FR-020）
export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ expenseId: string }>;
}) {
  const { expenseId } = await params;
  const { group, userId } = await requireBudgetedGroup();

  // 選択中グループの支出でなければ存在しないものとして扱う（001のFR-007, FR-029）
  const expense = await prisma.expenseRecord.findFirst({
    where: { id: expenseId, groupId: group.id },
    include: { paidBy: { select: { id: true, displayName: true } } },
  });
  if (!expense) {
    notFound();
  }
  const role = await getRole(userId, group.id);
  if (!role || !canModifyRecord(userId, role, expense)) {
    redirect(`/days/${expense.spentOn}`);
  }
  const members = await getGroupMembers(group.id);
  // 支払った人が退会していても、そのまま保存できるように候補に残す（007 FR-023）
  if (!members.some((m) => m.id === expense.paidById)) {
    members.push(expense.paidBy);
  }

  return (
    <ExpenseForm
      groupId={group.id}
      members={members}
      expenseId={expense.id}
      initial={{
        amount: expense.amount,
        title: expense.title,
        memo: expense.memo,
        paidById: expense.paidById,
        paymentMethod: expense.paymentMethod,
        fundSource: expense.fundSource,
        spentOn: expense.spentOn,
      }}
    />
  );
}
