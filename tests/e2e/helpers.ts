import { expect, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";

export const PASSWORD = "kakeibo-test-9x";

// 実行ごとに衝突しないログインIDを作る（E2EはローカルDBを共有するため）。4〜20文字の英数字と_
export function uniqueLoginId(prefix: string): string {
  const head = prefix.replace(/[^A-Za-z0-9]/g, "").slice(0, 6);
  return `${head}_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

// URLを直接開いたあと、フォームに入力する前にハイドレーションを待つ。待たずに入力すると、
// ハイドレーション時にReactが初期値で上書きし、入力が失われることがある
export async function gotoForInput(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

// 登録フォームを送信し、表示された復旧コードを返す
export async function signup(page: Page, loginId: string, displayName: string): Promise<string> {
  await gotoForInput(page, "/signup");
  await page.getByTestId("signup-loginid").fill(loginId);
  await page.getByTestId("signup-password").fill(PASSWORD);
  await page.getByTestId("signup-displayname").fill(displayName);
  await page.getByTestId("signup-submit").click();
  return page.getByTestId("recovery-code").innerText();
}

export async function login(page: Page, loginId: string) {
  await gotoForInput(page, "/login");
  await page.getByTestId("login-loginid").fill(loginId);
  await page.getByTestId("login-password").fill(PASSWORD);
  await page.getByTestId("login-submit").click();
  await page.waitForURL((url) => url.pathname !== "/login");
}

// 復旧コードを控えて進むと、そのままログインした状態になる（006 US1）
export async function signupAndLogin(page: Page, loginId: string, displayName: string) {
  const recoveryCode = await signup(page, loginId, displayName);
  await page.getByTestId("recovery-continue").click();
  await page.waitForURL((url) => url.pathname !== "/signup");
  return recoveryCode;
}

// ログイン直後に表示されるグループ作成フォームからグループを作る
export async function createGroup(page: Page, name: string) {
  await page.getByTestId("create-group-name").fill(name);
  await page.getByTestId("create-group-submit").click();
}

// グループを作り、続けて表示される予算画面（初回）で今月の設定額を保存する。カレンダーに着いて終わる
export async function createGroupWithBudget(page: Page, name: string, amount: number) {
  const thisMonth = currentYearMonthJst();
  await createGroup(page, name);
  await page.waitForURL(`/months/${thisMonth}/budget`);
  await page.getByTestId("budget-form-amount").fill(String(amount));
  await page.getByTestId("budget-form-submit").click();
  await page.waitForURL(`/months/${thisMonth}`);
}

export async function currentUserId(page: Page): Promise<string> {
  const session = await (await page.request.get("/api/auth/session")).json();
  return session.user.id;
}

// カレンダーの data-group-id から選択中グループのIDを読む
export async function groupIdOnCalendar(page: Page): Promise<string> {
  const groupId = await page.getByTestId("calendar").getAttribute("data-group-id");
  expect(groupId).toBeTruthy();
  return groupId!;
}

export async function addExpenseViaApi(
  page: Page,
  groupId: string,
  amount: number,
  spentOn: string,
  title = `支出 ${spentOn}`,
) {
  const response = await page.request.post(`/api/groups/${groupId}/expenses`, {
    data: {
      amount,
      title,
      paidById: await currentUserId(page),
      paymentMethod: "CASH",
      spentOn,
    },
  });
  expect(response.status()).toBe(201);
  return response.json();
}

// 招待の画面を開いて参加する（011 FR-001: 開いただけでは参加しない）
export async function acceptInvite(page: Page, invitePath: string) {
  await gotoForInput(page, invitePath);
  await page.getByTestId("invite-join").click();
}
