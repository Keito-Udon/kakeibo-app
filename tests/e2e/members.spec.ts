import { test, expect, type Browser, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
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
  await member.goto(invitePath);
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
  await expect(row(admin, "管理の人")).toContainText("管理者");
  await expect(row(admin, "一般の人")).not.toContainText("管理者");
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
