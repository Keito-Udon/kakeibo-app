import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getRole, isGroupMember } from "@/lib/groups";
import { logger } from "@/lib/logger";
import { canModifyRecord } from "@/lib/permissions";
import { depositUpdateSchema } from "@/lib/validation/deposit";

type Context = { params: Promise<{ groupId: string; depositId: string }> };

// ログイン、所属、対象の有無、権限をまとめて確認する（009 FR-005）
async function findEditable({ params }: Context) {
  const session = await auth();
  if (!session) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  const { groupId, depositId } = await params;
  const userId = session.user.id;
  const role = await getRole(userId, groupId);
  if (!role) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  const deposit = await prisma.deposit.findFirst({ where: { id: depositId, groupId } });
  if (!deposit) {
    return { error: NextResponse.json({ error: "deposit not found" }, { status: 404 }) };
  }
  if (!canModifyRecord(userId, role, deposit)) {
    logger.info("deposit.forbidden", { groupId, depositId, userId });
    return {
      error: NextResponse.json(
        { error: "この入金を変えられるのは、記録した人と管理者だけです" },
        { status: 403 },
      ),
    };
  }
  return { deposit, groupId, userId };
}

export async function PATCH(request: Request, context: Context) {
  const { error, deposit, groupId, userId } = await findEditable(context);
  if (error) return error;

  const parsed = depositUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  // 入金した人はメンバーに限る。元の人のままなら、抜けていてもよい（research.md #4）
  const { paidById } = parsed.data;
  if (paidById && paidById !== deposit.paidById && !(await isGroupMember(paidById, groupId))) {
    return NextResponse.json({ error: "paidById is not a group member" }, { status: 400 });
  }

  const updated = await prisma.deposit.update({
    where: { id: deposit.id },
    data: { ...parsed.data, updatedById: userId },
  });
  logger.info("deposit.update", { groupId, depositId: deposit.id, userId });
  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, context: Context) {
  const { error, deposit, groupId, userId } = await findEditable(context);
  if (error) return error;

  await prisma.deposit.delete({ where: { id: deposit.id } });
  logger.info("deposit.delete", { groupId, depositId: deposit.id, userId });
  return new NextResponse(null, { status: 204 });
}
