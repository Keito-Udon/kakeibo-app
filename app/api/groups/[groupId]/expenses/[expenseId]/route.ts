import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getRole, isGroupMember } from "@/lib/groups";
import { canModifyExpense } from "@/lib/permissions";
import { expenseUpdateSchema } from "@/lib/validation/expense";
import { logger } from "@/lib/logger";

function forbiddenToModify(groupId: string, expenseId: string, userId: string) {
  logger.info("expense.forbidden", { groupId, expenseId, userId });
  return NextResponse.json(
    { error: "この支出を変えられるのは、記録した人と管理者だけです" },
    { status: 403 },
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ groupId: string; expenseId: string }> },
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { groupId, expenseId } = await params;
  const role = await getRole(session.user.id, groupId);
  if (!role) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const existing = await prisma.expenseRecord.findFirst({
    where: { id: expenseId, groupId },
  });
  // 対象が既に削除されている場合は404（Edge Cases: 編集と削除の競合）
  if (!existing) {
    return NextResponse.json({ error: "expense not found" }, { status: 404 });
  }

  if (!canModifyExpense(session.user.id, role, existing)) {
    return forbiddenToModify(groupId, expenseId, session.user.id);
  }

  const body = await request.json();
  const parsed = expenseUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // 支払者はグループのメンバーに限る（FR-017）。元の支払者のままなら、退会していてもよい（007 FR-023）
  const { paidById } = parsed.data;
  if (paidById && paidById !== existing.paidById && !(await isGroupMember(paidById, groupId))) {
    return NextResponse.json({ error: "paidById is not a group member" }, { status: 400 });
  }

  // 支出日も変更できる（FR-020）
  const updated = await prisma.expenseRecord.update({
    where: { id: expenseId },
    data: { ...parsed.data, updatedById: session.user.id },
  });

  logger.info("expense.update", {
    groupId,
    expenseId,
    userId: session.user.id,
    spentOn: updated.spentOn,
  });

  return NextResponse.json(updated, { status: 200 });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ groupId: string; expenseId: string }> },
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { groupId, expenseId } = await params;
  const role = await getRole(session.user.id, groupId);
  if (!role) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const existing = await prisma.expenseRecord.findFirst({
    where: { id: expenseId, groupId },
  });
  if (!existing) {
    return NextResponse.json({ error: "expense not found" }, { status: 404 });
  }

  if (!canModifyExpense(session.user.id, role, existing)) {
    return forbiddenToModify(groupId, expenseId, session.user.id);
  }

  await prisma.expenseRecord.delete({ where: { id: expenseId } });

  logger.info("expense.delete", { groupId, expenseId, userId: session.user.id });

  return new NextResponse(null, { status: 204 });
}
