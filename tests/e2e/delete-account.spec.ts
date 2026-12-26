import { test, expect, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
  acceptInvite,
  addExpenseViaApi,
  createGroupWithBudget,
  gotoForInput,
  groupIdOnCalendar,
  PASSWORD,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 007: アカウント削除

async function deleteFromForm(page: Page, password: string) {
  await page.getByTestId("delete-password").fill(password);
  await page.getByTestId("delete-submit").click();
}

test("メニューから削除すると、ログインできなくなり、他の端末もログイン画面に戻る", async ({ browser }) => {
  const loginId = uniqueLoginId("delete");
  const page = await (await browser.newContext()).newPage();
  await signupAndLogin(page, loginId, "削除太郎");
  await createGroupWithBudget(page, "削除の家", 10000);

  const other = await (await browser.newContext()).newPage();
  await gotoForInput(other, "/login");
  await other.getByTestId("login-loginid").fill(loginId);
  await other.getByTestId("login-password").fill(PASSWORD);
  await other.getByTestId("login-submit").click();
  await other.waitForURL(/\/months\//);

  await page.getByTestId("header-menu-button").click();
  await page.getByTestId("header-menu-delete-account").click();
  await page.waitForURL("/delete-account");
  await page.waitForLoadState("networkidle");
  // 自分しかいないグループは一緒に消えることを、先に知らせる
  await expect(page.getByTestId("delete-group-names")).toContainText("削除の家");

  await deleteFromForm(page, "wrong-password");
  await expect(page.getByTestId("delete-error")).toHaveText("パスワードが違います");

  await deleteFromForm(page, PASSWORD);
  await page.waitForURL("/login?deleted=1");
  await expect(page.getByTestId("account-deleted")).toHaveText("アカウントを削除しました");

  await page.getByTestId("login-loginid").fill(loginId);
  await page.getByTestId("login-password").fill(PASSWORD);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("login-error")).toBeVisible();

  await other.reload();
  await other.waitForURL(/\/login/);
});

test("グループに入っていなくても削除できる", async ({ page }) => {
  await signupAndLogin(page, uniqueLoginId("nogrp"), "未参加");
  await page.getByTestId("groups-new-delete-account").click();
  await page.waitForURL("/delete-account");
  await page.waitForLoadState("networkidle");

  await deleteFromForm(page, PASSWORD);
  await page.waitForURL("/login?deleted=1");
});

test("残るメンバーの金額と残額は変わらず、名前が退会したユーザーになる", async ({ browser }) => {
  const thisMonth = currentYearMonthJst();
  const spentOn = `${thisMonth}-05`;
  const page = await (await browser.newContext()).newPage();
  await signupAndLogin(page, uniqueLoginId("stay"), "残る人");
  await createGroupWithBudget(page, "残る家", 10000);
  const groupId = await groupIdOnCalendar(page);
  const invite = await (await page.request.post(`/api/groups/${groupId}/invite`)).json();

  const leaving = await (await browser.newContext()).newPage();
  await signupAndLogin(leaving, uniqueLoginId("leave"), "去る人");
  await acceptInvite(leaving, new URL(invite.inviteUrl).pathname);
  await leaving.waitForURL(`/months/${thisMonth}`);
  const expense = await addExpenseViaApi(leaving, groupId, 3000, spentOn, "去る人の買い物");

  await gotoForInput(leaving, "/delete-account");
  await deleteFromForm(leaving, PASSWORD);
  await leaving.waitForURL("/login?deleted=1");

  await page.reload();
  await expect(page.getByTestId("calendar-remaining")).toContainText("7,000");
  await expect(page.getByTestId("member-spending-item").first()).toContainText("退会したユーザー");
  await expect(page.getByTestId("member-spending-item").first()).toContainText("3,000");

  await page.goto(`/days/${spentOn}`);
  await expect(page.getByTestId("day-expense-item")).toContainText("退会したユーザー");

  // 支払った人を変えずに直せる
  await gotoForInput(page, `/expenses/${expense.id}/edit`);
  await expect(page.getByTestId("expense-form-paid-by")).toHaveValue(expense.paidById);
  await page.getByTestId("expense-form-memo").fill("あとから追記");
  await page.getByTestId("expense-form-submit").click();
  await page.waitForURL(`/days/${spentOn}`);
  await expect(page.getByTestId("day-expense-item")).toContainText("退会したユーザー");

  // 新しい支出の候補には出ない
  await page.goto("/expenses/new");
  await expect(page.getByTestId("expense-form-paid-by").locator("option")).toHaveText(["残る人"]);
});
