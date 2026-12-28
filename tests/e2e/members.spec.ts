import { test, expect, type Browser, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
  acceptInvite,
  addExpenseViaApi,
  createGroupWithBudget,
  groupIdOnCalendar,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 008: メンバーの管理

const thisMonth = currentYearMonthJst();

// 管理者と一般メンバーの2人がいるグループを作る
async function setup(browser: Browser) {
  const admin = await (await browser.newContext()).newPage();
  await signupAndLogin(admin, uniqueLoginId("boss"), "管理の人");
  await createGroupWithBudget(admin, "管理の家", 10000);
  const groupId = await groupIdOnCalendar(admin);
  const invite = await (await admin.request.post(`/api/groups/${groupId}/invite`)).json();
  const invitePath = new URL(invite.inviteUrl).pathname;

  const member = await (await browser.newContext()).newPage();
  await signupAndLogin(member, uniqueLoginId("guest"), "一般の人");
  await acceptInvite(member, invitePath);
  await member.waitForURL(`/months/${thisMonth}`);
  return { admin, member, groupId, invitePath };
}

async function openMembers(page: Page) {
  await page.goto(`/months/${thisMonth}`);
  await page.waitForLoadState("networkidle");
  await page.getByTestId("header-menu-button").click();
  await page.getByTestId("header-menu-members").click();
  await page.waitForURL("/members");
  await page.waitForLoadState("networkidle");
  // 確認のダイアログは、すべて「OK」にする
  page.removeAllListeners("dialog");
  page.on("dialog", (dialog) => dialog.accept());
}

const row = (page: Page, name: string) => page.getByTestId("member-item").filter({ hasText: name });

test("退出すると見られなくなり、支払いは退出の印つきで残る", async ({ browser }) => {
  const { admin, member, groupId } = await setup(browser);
  await addExpenseViaApi(member, groupId, 3000, `${thisMonth}-05`);

  await openMembers(admin);
  await expect(row(admin, "管理の人").getByTestId("member-admin-badge")).toBeVisible();
  await expect(row(admin, "一般の人").getByTestId("member-admin-badge")).toHaveCount(0);
  await admin.getByTestId("member-leave").click();
  await expect(admin.getByTestId("member-error")).toHaveText("先に他の管理者を指定してください");

  await openMembers(member);
  await member.getByTestId("member-leave").click();
  await member.waitForURL("/groups/new");
  expect((await member.request.get(`/api/groups/${groupId}/months/${thisMonth}`)).status()).toBe(403);

  await admin.goto(`/months/${thisMonth}`);
  await expect(admin.getByTestId("member-spending")).toContainText("一般の人（退出）");
  await expect(admin.getByTestId("calendar-remaining")).toContainText("7,000");
});

test("管理者を引き継いで退出できる", async ({ browser }) => {
  const { admin, member } = await setup(browser);

  await openMembers(member);
  await expect(member.getByTestId("member-promote")).toHaveCount(0);
  await expect(member.getByTestId("member-remove")).toHaveCount(0);

  await openMembers(admin);
  await row(admin, "一般の人").getByTestId("member-promote").click();
  await expect(row(admin, "一般の人").getByTestId("member-admin-badge")).toBeVisible();
  // 027: 自分は一般にできない。管理者になった相手に戻してもらう
  await expect(row(admin, "一般の人").getByTestId("member-demote")).toBeVisible();
  await expect(row(admin, "管理の人").getByTestId("member-demote")).toHaveCount(0);
  await openMembers(member);
  await row(member, "管理の人").getByTestId("member-demote").click();
  await expect(row(member, "管理の人").getByTestId("member-admin-badge")).toHaveCount(0);
  await openMembers(admin);
  await expect(admin.getByTestId("member-remove")).toHaveCount(0);
  await admin.getByTestId("member-leave").click();
  await admin.waitForURL("/groups/new");
});

test("除外された人は画面が切り替わり、古いリンクで戻れない", async ({ browser }) => {
  const { admin, member, invitePath } = await setup(browser);
  await member.goto(`/months/${thisMonth}`);

  await openMembers(admin);
  await row(admin, "一般の人").getByTestId("member-remove").click();
  await expect(admin.getByTestId("member-message")).toContainText("招待リンクを無効にしました");
  await expect(admin.getByTestId("member-item")).toHaveCount(1);

  // 開いたままのカレンダーは、定期取得で気づいて移る
  await member.waitForURL("/groups/new", { timeout: 15_000 });
  await member.goto(invitePath);
  await expect(member.getByTestId("invite-error")).toBeVisible();
});

// 027 FR-004
test("自分1人のグループでは、一般に戻す操作の代わりに案内が出る", async ({ page }) => {
  await signupAndLogin(page, uniqueLoginId("alone"), "一人の人");
  await createGroupWithBudget(page, "一人の家", 10000);
  await openMembers(page);
  await expect(page.getByTestId("member-alone-hint")).toHaveText("他のメンバーが参加すると、管理者に指定できます");
  await expect(page.getByTestId("member-demote")).toHaveCount(0);
});
