import { test, expect, type Browser, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
  acceptInvite,
  addExpenseViaApi,
  createGroupWithBudget,
  gotoForInput,
  groupIdOnCalendar,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 009: 入金の記録と財布の残高

const thisMonth = currentYearMonthJst();
const day = `${thisMonth}-05`;

async function setup(browser: Browser) {
  const admin = await (await browser.newContext()).newPage();
  await signupAndLogin(admin, uniqueLoginId("treas"), "会計の人");
  await createGroupWithBudget(admin, "集金の会", 50000);
  const groupId = await groupIdOnCalendar(admin);
  const invite = await (await admin.request.post(`/api/groups/${groupId}/invite`)).json();

  const member = await (await browser.newContext()).newPage();
  await signupAndLogin(member, uniqueLoginId("clubm"), "部員");
  await acceptInvite(member, new URL(invite.inviteUrl).pathname);
  await member.waitForURL(`/months/${thisMonth}`);
  return { admin, member, groupId };
}

async function addDeposit(page: Page, amount: number, memo = "") {
  await gotoForInput(page, "/deposits/new");
  await page.getByTestId("deposit-form-amount").fill(String(amount));
  await page.getByTestId("deposit-form-memo").fill(memo);
  await page.getByTestId("deposit-form-submit").click();
  await page.waitForURL("/deposits");
}

test("入金を記録すると残高が出て、支出で減り、他のメンバーにも反映される", async ({ browser }) => {
  const { admin, member, groupId } = await setup(browser);
  await expect(admin.getByTestId("calendar-remaining")).toContainText("50,000円");
  await expect(admin.getByTestId("calendar-balance")).toHaveCount(0);

  await admin.getByTestId("header-menu-button").click();
  await admin.getByTestId("header-menu-deposits").click();
  await admin.waitForURL("/deposits");
  await addDeposit(admin, 10000, "4月の会費");
  await expect(admin.getByTestId("deposit-balance")).toContainText("10,000円");
  await expect(admin.getByTestId("deposit-item")).toContainText("4月の会費");
  await expect(admin.getByTestId("deposit-item")).toContainText("会計の人");

  await member.reload();
  await expect(member.getByTestId("calendar-balance")).toContainText("10,000円");
  await addExpenseViaApi(admin, groupId, 3000, day);
  await expect(member.getByTestId("calendar-balance")).toContainText("7,000円", { timeout: 10_000 });
  await member.getByTestId("calendar-balance").click();
  await member.waitForURL("/deposits");
  await expect(member.getByTestId("deposit-balance")).toContainText("7,000円");

  const outsider = await (await browser.newContext()).newPage();
  await signupAndLogin(outsider, uniqueLoginId("other"), "部外者");
  expect((await outsider.request.get(`/api/groups/${groupId}/deposits`)).status()).toBe(403);
});

test("立て替えの支出は残高を変えず、残額には含まれる", async ({ browser }) => {
  const { admin } = await setup(browser);
  await addDeposit(admin, 10000);

  await gotoForInput(admin, `/expenses/new?date=${day}`);
  await expect(admin.getByTestId("expense-form-fund-source")).toHaveValue("WALLET");
  await admin.getByTestId("expense-form-amount").fill("2000");
  await admin.getByTestId("expense-form-title").fill("自分で買った備品");
  await admin.getByTestId("expense-form-fund-source").selectOption("PERSONAL");
  await admin.getByTestId("expense-form-submit").click();
  await admin.waitForURL(`/days/${day}`);
  await expect(admin.getByTestId("day-expense-item")).toContainText("立て替え");

  await admin.goto(`/months/${thisMonth}`);
  await expect(admin.getByTestId("calendar-remaining")).toContainText("48,000円");
  await expect(admin.getByTestId("calendar-balance")).toContainText("10,000円");

  // 出どころを直すと、残高に反映される
  await admin.goto(`/days/${day}`);
  await admin.getByTestId("day-expense-edit").click();
  await admin.waitForURL(/\/edit$/);
  await admin.waitForLoadState("networkidle");
  await expect(admin.getByTestId("expense-form-fund-source")).toHaveValue("PERSONAL");
  await admin.getByTestId("expense-form-fund-source").selectOption("WALLET");
  await admin.getByTestId("expense-form-submit").click();
  await admin.waitForURL(`/days/${day}`);
  await expect(admin.getByTestId("day-expense-item")).not.toContainText("立て替え");
  await admin.goto(`/months/${thisMonth}`);
  await expect(admin.getByTestId("calendar-balance")).toContainText("8,000円");
});

test("入金は、記録した本人と管理者だけが直せる", async ({ browser }) => {
  const { admin, member, groupId } = await setup(browser);
  await addDeposit(admin, 10000, "管理者の記録");
  await addDeposit(member, 3000, "部員の記録");
  const item = (page: Page, memo: string) =>
    page.getByTestId("deposit-item").filter({ hasText: memo });

  // 一般メンバーは、自分の記録だけ操作できる
  await expect(item(member, "部員の記録").getByTestId("deposit-edit")).toBeVisible();
  await expect(item(member, "管理者の記録").getByTestId("deposit-edit")).toHaveCount(0);
  await expect(item(member, "管理者の記録").getByTestId("deposit-delete")).toHaveCount(0);
  const list = await (await member.request.get(`/api/groups/${groupId}/deposits`)).json();
  const adminDeposit = list.deposits.find((d: { memo: string }) => d.memo === "管理者の記録");
  const url = `/api/groups/${groupId}/deposits/${adminDeposit.id}`;
  expect((await member.request.patch(url, { data: { amount: 1 } })).status()).toBe(403);
  expect((await member.request.delete(url)).status()).toBe(403);
  await member.goto(`/deposits/${adminDeposit.id}/edit`);
  await member.waitForURL("/deposits");

  // 本人の編集
  await item(member, "部員の記録").getByTestId("deposit-edit").click();
  await member.waitForURL(/\/edit$/);
  await member.waitForLoadState("networkidle");
  await member.getByTestId("deposit-form-amount").fill("4000");
  await member.getByTestId("deposit-form-submit").click();
  await member.waitForURL("/deposits");
  await expect(member.getByTestId("deposit-balance")).toContainText("14,000円");

  // 抜けた人の入金は、人を変えずに管理者が直せる
  await member.goto("/members");
  await member.waitForLoadState("networkidle");
  member.on("dialog", (dialog) => dialog.accept());
  await member.getByTestId("member-leave").click();
  await member.waitForURL("/groups/new");

  await admin.goto("/deposits");
  await item(admin, "部員の記録").getByTestId("deposit-edit").click();
  await admin.waitForURL(/\/edit$/);
  await admin.waitForLoadState("networkidle");
  await admin.getByTestId("deposit-form-memo").fill("部員の記録（確認済み）");
  await admin.getByTestId("deposit-form-submit").click();
  await admin.waitForURL("/deposits");
  await expect(item(admin, "確認済み")).toContainText("部員");

  // 消された入金を編集して保存すると、知らせる
  await item(admin, "確認済み").getByTestId("deposit-edit").click();
  await admin.waitForURL(/\/edit$/);
  await admin.waitForLoadState("networkidle");
  const editedId = admin.url().split("/").at(-2);
  expect((await admin.request.delete(`/api/groups/${groupId}/deposits/${editedId}`)).status()).toBe(204);
  await admin.getByTestId("deposit-form-submit").click();
  await expect(admin.getByTestId("deposit-form-error")).toHaveText("この入金は既に削除されています");

  // 管理者は、確認してから削除できる
  await admin.goto("/deposits");
  admin.on("dialog", (dialog) => dialog.accept());
  await item(admin, "管理者の記録").getByTestId("deposit-delete").click();
  await expect(admin.getByTestId("deposit-empty")).toBeVisible();
});
