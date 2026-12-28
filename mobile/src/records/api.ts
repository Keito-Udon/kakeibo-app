// 支出、予算、入金の窓口（014の /api/v1）。画面の部品は使わない
import { type Client, NetworkError } from "../api/client";
import { InputError } from "../auth/session";
import { type Group, loadHome } from "../groups/api";

export type PaymentMethod = "CASH" | "MOBILE";
export type FundSource = "WALLET" | "PERSONAL";
type Person = { id: string; displayName: string };

export type Month = {
  yearMonth: string;
  budget: { setAmount: number; carryover: number; total: number } | null;
  spent: number;
  remaining: number | null;
  useBudget: boolean;
  budgetEditable: boolean;
  needsBudgetDecision: boolean;
  balance: number | null;
  dailyTotals: Record<string, number>;
  memberTotals: { userId: string; displayName: string; amount: number; percent: number | null }[];
};
export type Expense = {
  id: string;
  amount: number;
  title: string;
  memo: string;
  paidById: string;
  paidBy: Person;
  paymentMethod: PaymentMethod;
  fundSource: FundSource;
  spentOn: string;
  canModify: boolean;
};
export type Day = { date: string; total: number; expenses: Expense[] };
export type Deposit = {
  id: string;
  amount: number;
  paidById: string;
  paidBy: Person;
  depositedOn: string;
  memo: string;
  canModify: boolean;
};
export type Deposits = { balance: number | null; deposits: Deposit[] };
export type Member = { userId: string; displayName: string };

// 入力欄の値。金額は文字のまま持つ
export type ExpenseDraft = {
  amount: string;
  title: string;
  memo: string;
  paidById: string;
  paymentMethod: PaymentMethod;
  fundSource: FundSource;
  spentOn: string;
};
export type DepositDraft = { amount: string; paidById: string; depositedOn: string; memo: string };

export const UNCONFIRMED =
  "保存できたか分かりません。このままもう一度「保存する」を押してください（二重には記録されません）。画面を閉じた場合は、一覧を確認してください";

const groupPath = (groupId: string) => `/groups/${groupId}`;

export async function loadCalendar(
  client: Client,
  yearMonth: string,
): Promise<{ group: Group | null; month: Month | null }> {
  const { current } = await loadHome(client);
  if (!current) return { group: null, month: null };
  const month = await client.request<Month>("GET", `${groupPath(current.id)}/months/${yearMonth}`);
  return { group: current, month };
}

export const loadDay = (client: Client, groupId: string, date: string) =>
  client.request<Day>("GET", `${groupPath(groupId)}/days/${date}`);

export const loadDeposits = (client: Client, groupId: string) =>
  client.request<Deposits>("GET", `${groupPath(groupId)}/deposits`);

export const loadExpense = (client: Client, groupId: string, id: string) =>
  client.request<Expense>("GET", `${groupPath(groupId)}/expenses/${id}`);

// 支出と入金の入力で使う、今のメンバーと自分
export async function loadPeople(client: Client, groupId: string) {
  const [me, { members }] = await Promise.all([
    client.request<{ id: string }>("GET", "/me"),
    client.request<{ members: Member[] }>("GET", `${groupPath(groupId)}/members`),
  ]);
  return { myId: me.id, members };
}

// 抜けた人の記録を直す時は、その人のままにできるように候補に残す
export function payerOptions(members: Member[], current?: Person) {
  const options = members.map((m) => ({ value: m.userId, label: m.displayName }));
  if (current && !options.some((o) => o.value === current.id)) {
    options.push({ value: current.id, label: current.displayName });
  }
  return options;
}

// 範囲の確認はサーバーに任せ、数にできるかだけを見る。全角と桁の区切りは受け付ける
function parseAmount(text: string): number {
  const value = text.normalize("NFKC").replace(/[,\s]/g, "");
  if (!/^\d+$/.test(value)) throw new InputError("金額は整数で入力してください");
  return Number(value);
}

// 追加は、返事だけが届かなかった場合に二重に記録しないように、確認を促す（017 research.md #5）
async function add(client: Client, path: string, body: unknown) {
  try {
    await client.request("POST", path, body);
  } catch (error) {
    if (error instanceof NetworkError) throw new InputError(UNCONFIRMED);
    throw error;
  }
}

// 送信の番号は追加の時だけ送る（030）。同じ番号の送り直しは、サーバーが1件にまとめる
async function save(client: Client, path: string, body: object, id?: string, requestId?: string) {
  if (id) await client.request("PATCH", `${path}/${id}`, body);
  else await add(client, path, { ...body, requestId });
}

export async function saveExpense(
  client: Client,
  groupId: string,
  draft: ExpenseDraft,
  id?: string,
  requestId?: string,
) {
  const amount = parseAmount(draft.amount);
  if (!draft.title.trim()) throw new InputError("タイトルを入力してください");
  await save(client, `${groupPath(groupId)}/expenses`, { ...draft, amount }, id, requestId);
}

export async function deleteExpense(client: Client, groupId: string, id: string) {
  await client.request("DELETE", `${groupPath(groupId)}/expenses/${id}`);
}

export async function saveDeposit(
  client: Client,
  groupId: string,
  draft: DepositDraft,
  id?: string,
  requestId?: string,
) {
  const amount = parseAmount(draft.amount);
  await save(client, `${groupPath(groupId)}/deposits`, { ...draft, amount }, id, requestId);
}

export async function deleteDeposit(client: Client, groupId: string, id: string) {
  await client.request("DELETE", `${groupPath(groupId)}/deposits/${id}`);
}

export async function setBudget(client: Client, groupId: string, yearMonth: string, amount: string) {
  await client.request("PUT", `${groupPath(groupId)}/months/${yearMonth}/budget`, {
    amount: parseAmount(amount),
  });
}
