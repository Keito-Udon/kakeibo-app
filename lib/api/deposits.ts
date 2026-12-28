import { requireRole } from "@/lib/api/access";
import { forbidden, invalidInput, notFound, rateLimited } from "@/lib/api/error";
import { readJson } from "@/lib/api/body";
import type { Reply, UserInput } from "@/lib/api/route";
import { prisma } from "@/lib/db";
import { getBalance, listDeposits } from "@/lib/deposits";
import { isGroupMember } from "@/lib/groups";
import { isDuplicate, parseRequestId } from "@/lib/api/request-id";
import { logger } from "@/lib/logger";
import { limiters } from "@/lib/rate-limit";
import { canModifyRecord } from "@/lib/permissions";
import {
  DEPOSIT_MAX_AMOUNT,
  depositInputSchema,
  depositUpdateSchema,
} from "@/lib/validation/deposit";
import { MEMO_MAX_CHARS } from "@/lib/validation/expense";

type GroupParams = { groupId: string };
type DepositParams = { groupId: string; depositId: string };

const INPUT_ERROR = `入力を確認してください（金額は1円以上${DEPOSIT_MAX_AMOUNT.toLocaleString("ja-JP")}円以下、メモは${MEMO_MAX_CHARS}文字以内、日付は必須です）`;
const PAYER_ERROR = "入金した人は、グループのメンバーから選んでください";

// 入金の一覧と残高（009 FR-004, FR-012）
export async function getDeposits({ userId, params }: UserInput<GroupParams>): Promise<Reply> {
  const { groupId } = params;
  const role = await requireRole(userId, groupId);
  const group = await prisma.group.findUniqueOrThrow({ where: { id: groupId } });
  const [balance, deposits] = await Promise.all([
    getBalance(groupId, { always: !group.useBudget }),
    listDeposits(groupId),
  ]);
  return {
    data: {
      balance,
      deposits: deposits.map((d) => ({ ...d, canModify: canModifyRecord(userId, role, d) })),
    },
  };
}

// 入金は、メンバーなら誰でも記録できる（009 FR-001, D-03）
export async function createDeposit({
  request,
  userId,
  params,
}: UserInput<GroupParams>): Promise<Reply> {
  const { groupId } = params;
  await requireRole(userId, groupId);
  const body = await readJson(request);
  const parsed = depositInputSchema.safeParse(body);
  const requestId = parseRequestId(body);
  if (!parsed.success || !requestId.success) throw invalidInput(INPUT_ERROR);
  // 支払者はグループのメンバーに限る（FR-017）
  if (!(await isGroupMember(parsed.data.paidById, groupId))) throw invalidInput(PAYER_ERROR);

  // 同じ番号の送り直しは、前の記録を今回の内容に直して返す（030 FR-003）。回数の上限には数えない
  const key = requestId.data ? { groupId, createdById: userId, requestId: requestId.data } : null;
  const resend = async () => {
    if (!key) return null;
    const where = { groupId_createdById_requestId: key };
    if (!(await prisma.deposit.findUnique({ where }))) return null;
    const deposit = await prisma.deposit.update({ where, data: parsed.data });
    logger.info("deposit.create.repeat", { groupId, depositId: deposit.id, userId });
    return { status: 201, data: deposit };
  };
  const repeated = await resend();
  if (repeated) return repeated;
  if (!limiters.recordCreate.take(userId)) throw rateLimited();

  let deposit;
  try {
    deposit = await prisma.deposit.create({
      data: { ...parsed.data, groupId, createdById: userId, requestId: requestId.data },
    });
  } catch (error) {
    const concurrent = isDuplicate(error) ? await resend() : null;
    if (concurrent) return concurrent;
    throw error;
  }
  logger.info("deposit.create", { groupId, depositId: deposit.id, userId, amount: deposit.amount });
  return { status: 201, data: deposit };
}

// 所属、対象の有無、権限をまとめて確認する（009 FR-005）
async function findEditable({ userId, params }: UserInput<DepositParams>) {
  const { groupId, depositId } = params;
  const role = await requireRole(userId, groupId);
  const deposit = await prisma.deposit.findFirst({ where: { id: depositId, groupId } });
  if (!deposit) throw notFound("この入金は既に削除されています");
  if (!canModifyRecord(userId, role, deposit)) {
    logger.info("deposit.forbidden", { groupId, depositId, userId });
    throw forbidden("この入金を変えられるのは、記録した人と管理者だけです");
  }
  return deposit;
}

export async function updateDeposit(input: UserInput<DepositParams>): Promise<Reply> {
  const deposit = await findEditable(input);
  const { groupId } = input.params;
  const parsed = depositUpdateSchema.safeParse(await readJson(input.request));
  if (!parsed.success) throw invalidInput(INPUT_ERROR);
  // 元の人のままなら、抜けていてもよい（research.md #4）
  const { paidById } = parsed.data;
  if (paidById && paidById !== deposit.paidById && !(await isGroupMember(paidById, groupId))) {
    throw invalidInput(PAYER_ERROR);
  }

  const updated = await prisma.deposit.update({
    where: { id: deposit.id },
    data: { ...parsed.data, updatedById: input.userId },
  });
  logger.info("deposit.update", { groupId, depositId: deposit.id, userId: input.userId });
  return { data: updated };
}

export async function deleteDeposit(input: UserInput<DepositParams>): Promise<Reply> {
  const deposit = await findEditable(input);
  await prisma.deposit.delete({ where: { id: deposit.id } });
  logger.info("deposit.delete", {
    groupId: input.params.groupId,
    depositId: deposit.id,
    userId: input.userId,
  });
  return { status: 204 };
}
