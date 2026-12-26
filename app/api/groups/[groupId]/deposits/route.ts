import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getBalance, listDeposits } from "@/lib/deposits";
import { getRole, isGroupMember } from "@/lib/groups";
import { logger } from "@/lib/logger";
import { canModifyRecord } from "@/lib/permissions";
import { depositInputSchema } from "@/lib/validation/deposit";

type Context = { params: Promise<{ groupId: string }> };

// 入金の一覧と残高。SWRのポーリング対象（009 FR-004, FR-012）
export async function GET(_request: Request, { params }: Context) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { groupId } = await params;
  const role = await getRole(session.user.id, groupId);
  if (!role) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
  const [balance, deposits] = await Promise.all([
    getBalance(groupId, { always: !group.useBudget }),
    listDeposits(groupId),
  ]);
  return NextResponse.json({
    balance,
    deposits: deposits.map((d) => ({ ...d, canModify: canModifyRecord(session.user.id, role, d) })),
  });
}

// 入金は、メンバーなら誰でも記録できる（009 FR-001, D-03）
export async function POST(request: Request, { params }: Context) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { groupId } = await params;
  if (!(await isGroupMember(session.user.id, groupId))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = depositInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  if (!(await isGroupMember(parsed.data.paidById, groupId))) {
    return NextResponse.json({ error: "paidById is not a group member" }, { status: 400 });
  }

  const deposit = await prisma.deposit.create({
    data: { ...parsed.data, groupId, createdById: session.user.id },
  });
  logger.info("deposit.create", {
    groupId,
    depositId: deposit.id,
    userId: session.user.id,
    amount: deposit.amount,
  });
  return NextResponse.json(deposit, { status: 201 });
}
