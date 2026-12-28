import { requireRole } from "@/lib/api/access";
import { forbidden, invalidInput, notFound, rateLimited } from "@/lib/api/error";
import { readJson } from "@/lib/api/body";
import type { Reply, UserInput } from "@/lib/api/route";
import { isValidDate } from "@/lib/date";
import { prisma } from "@/lib/db";
import { getDayExpenses } from "@/lib/expenses";
import { isGroupMember } from "@/lib/groups";
import { isDuplicate, parseRequestId } from "@/lib/api/request-id";
import { logger } from "@/lib/logger";
import { limiters } from "@/lib/rate-limit";
import { canModifyRecord } from "@/lib/permissions";
import {
  expenseInputSchema,
  expenseUpdateSchema,
  MEMO_MAX_CHARS,
  TITLE_MAX_CHARS,
} from "@/lib/validation/expense";
import { AMOUNT_RANGE_TEXT } from "@/lib/validation/limits";

type GroupParams = { groupId: string };
type ExpenseParams = { groupId: string; expenseId: string };

const INPUT_ERROR = `入力を確認してください（金額は${AMOUNT_RANGE_TEXT}、タイトルは${TITLE_MAX_CHARS}文字以内で必須、メモは${MEMO_MAX_CHARS}文字以内、支出日は必須です）`;
const PAYER_ERROR = "支払った人は、グループのメンバーから選んでください";

export async function getDay({
  userId,
  params,
}: UserInput<{ groupId: string; date: string }>): Promise<Reply> {
  const { groupId, date } = params;
  const role = await requireRole(userId, groupId);
  if (!isValidDate(date)) throw invalidInput(`日付の指定が正しくありません: ${date}`);

  const day = await getDayExpenses(groupId, date);
  return {
    data: {
      ...day,
      expenses: day.expenses.map((e) => ({ ...e, canModify: canModifyRecord(userId, role, e) })),
    },
  };
}

export async function createExpense({
  request,
  userId,
  params,
}: UserInput<GroupParams>): Promise<Reply> {
  const { groupId } = params;
  await requireRole(userId, groupId);
  const body = await readJson(request);
  const parsed = expenseInputSchema.safeParse(body);
  const requestId = parseRequestId(body);
  if (!parsed.success || !requestId.success) throw invalidInput(INPUT_ERROR);
  // 支払者はグループのメンバーに限る（FR-017）
  if (!(await isGroupMember(parsed.data.paidById, groupId))) throw invalidInput(PAYER_ERROR);

  // 同じ番号の送り直しは、前の記録を今回の内容に直して返す（030 FR-003）。回数の上限には数えない
  const key = requestId.data ? { groupId, createdById: userId, requestId: requestId.data } : null;
  const resend = async () => {
    if (!key) return null;
    const where = { groupId_createdById_requestId: key };
    if (!(await prisma.expenseRecord.findUnique({ where }))) return null;
    const expense = await prisma.expenseRecord.update({ where, data: parsed.data });
    logger.info("expense.create.repeat", { groupId, expenseId: expense.id, userId });
    return { status: 201, data: expense };
  };
  const repeated = await resend();
  if (repeated) return repeated;
  if (!limiters.recordCreate.take(userId)) throw rateLimited();

  let expense;
  try {
    expense = await prisma.expenseRecord.create({
      data: { ...parsed.data, groupId, createdById: userId, requestId: requestId.data },
    });
  } catch (error) {
    const concurrent = isDuplicate(error) ? await resend() : null;
    if (concurrent) return concurrent;
    throw error;
  }
  logger.info("expense.create", {
    groupId,
    expenseId: expense.id,
    userId,
    amount: expense.amount,
    spentOn: expense.spentOn,
  });
  return { status: 201, data: expense };
}

// 対象が既に削除されている場合は404（Edge Cases: 編集と削除の競合）
async function findExpense({ groupId, expenseId }: ExpenseParams) {
  const expense = await prisma.expenseRecord.findFirst({
    where: { id: expenseId, groupId },
    include: { paidBy: { select: { id: true, displayName: true } } },
  });
  if (!expense) throw notFound("この支出は既に削除されています");
  return expense;
}

async function findEditable({ userId, params }: UserInput<ExpenseParams>) {
  const role = await requireRole(userId, params.groupId);
  const expense = await findExpense(params);
  if (!canModifyRecord(userId, role, expense)) {
    logger.info("expense.forbidden", { ...params, userId });
    throw forbidden("この支出を変えられるのは、記録した人と管理者だけです");
  }
  return expense;
}

export async function getExpense({ userId, params }: UserInput<ExpenseParams>): Promise<Reply> {
  const role = await requireRole(userId, params.groupId);
  const expense = await findExpense(params);
  return { data: { ...expense, canModify: canModifyRecord(userId, role, expense) } };
}

export async function updateExpense(input: UserInput<ExpenseParams>): Promise<Reply> {
  const existing = await findEditable(input);
  const { userId, params } = input;
  const { groupId, expenseId } = params;
  const parsed = expenseUpdateSchema.safeParse(await readJson(input.request));
  if (!parsed.success) throw invalidInput(INPUT_ERROR);

  // 元の支払者のままなら、退会していてもよい（007 FR-023）
  const { paidById } = parsed.data;
  if (paidById && paidById !== existing.paidById && !(await isGroupMember(paidById, groupId))) {
    throw invalidInput(PAYER_ERROR);
  }

  // 支出日も変更できる（FR-020）
  const updated = await prisma.expenseRecord.update({
    where: { id: expenseId },
    data: { ...parsed.data, updatedById: userId },
  });
  logger.info("expense.update", { groupId, expenseId, userId, spentOn: updated.spentOn });
  return { data: updated };
}

export async function deleteExpense(input: UserInput<ExpenseParams>): Promise<Reply> {
  await findEditable(input);
  const { groupId, expenseId } = input.params;
  await prisma.expenseRecord.delete({ where: { id: expenseId } });
  logger.info("expense.delete", { groupId, expenseId, userId: input.userId });
  return { status: 204 };
}
