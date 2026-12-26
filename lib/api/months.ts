import { requireRole } from "@/lib/api/access";
import { ApiError, invalidInput } from "@/lib/api/error";
import { readJson, type Reply, type UserInput } from "@/lib/api/route";
import { canSetBudget, getMonthSummary, needsBudgetDecision, setMonthlyBudget } from "@/lib/budget";
import { isValidYearMonth } from "@/lib/date";
import { prisma } from "@/lib/db";
import { getBalance } from "@/lib/deposits";
import { AMOUNT_RANGE_TEXT } from "@/lib/validation/limits";
import { monthlyBudgetInputSchema } from "@/lib/validation/expense";

type MonthParams = { groupId: string; yearMonth: string };

async function checkMonth({ userId, params }: UserInput<MonthParams>) {
  await requireRole(userId, params.groupId);
  if (!isValidYearMonth(params.yearMonth)) {
    throw invalidInput(`月の指定が正しくありません: ${params.yearMonth}`);
  }
}

async function monthData({ groupId, yearMonth }: MonthParams) {
  const summary = await getMonthSummary(groupId, yearMonth);
  // 予算を使わないグループは、入金がなくても残高を出す（010 FR-004）
  const balance = await getBalance(groupId, { always: !summary.useBudget });
  return { ...summary, balance };
}

export async function getMonth(input: UserInput<MonthParams>): Promise<Reply> {
  await checkMonth(input);
  return { data: await monthData(input.params) };
}

// アプリは画面の移動を自分で決めるので、予算の決定が必要かも返す
export async function getMonthForApp(input: UserInput<MonthParams>): Promise<Reply> {
  await checkMonth(input);
  const group = await prisma.group.findUniqueOrThrow({ where: { id: input.params.groupId } });
  const data = await monthData(input.params);
  return { data: { ...data, needsBudgetDecision: await needsBudgetDecision(group) } };
}

export async function setBudget(input: UserInput<MonthParams>): Promise<Reply> {
  await checkMonth(input);
  const { groupId, yearMonth } = input.params;
  const parsed = monthlyBudgetInputSchema.safeParse(await readJson(input.request));
  if (!parsed.success) {
    throw invalidInput(`予算は${AMOUNT_RANGE_TEXT}の整数で入力してください`);
  }
  if (!(await canSetBudget(groupId, yearMonth))) {
    throw new ApiError(409, "budget_not_used", "このグループは、この月の予算を使いません");
  }
  const budget = await setMonthlyBudget(groupId, yearMonth, parsed.data.amount, input.userId);
  return { data: { yearMonth: budget.yearMonth, amount: budget.amount } };
}
