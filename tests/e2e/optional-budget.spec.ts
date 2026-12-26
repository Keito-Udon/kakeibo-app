import { test, expect, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import { acceptInvite, addExpenseViaApi, groupIdOnCalendar, signupAndLogin, uniqueLoginId } from "./helpers";

// 010: 予算を使うかどうかの選択

const thisMonth = currentYearMonthJst();
const day = `${thisMonth}-05`;

// ログイン直後のグループ作成画面で、予算を使わないグループを作る
async function createWithoutBudget(page: Page, name: string) {
  await page.getByTestId("create-group-name").fill(name);
  await page.getByTestId("create-group-use-budget").uncheck();
  await page.getByTestId("create-group-submit").click();
  await page.waitForURL(`/months/${thisMonth}`);
}

test("予算を使わないグループは、決定画面なしで残高を使う", async ({ page }) => {
  await signupAndLogin(page, uniqueLoginId("nobud"), "会計");
  await createWithoutBudget(page, "集金だけの会");
  const groupId = await groupIdOnCalendar(page);

  await expect(page.getByTestId("calendar-balance")).toContainText("0円");
  await expect(page.getByTestId("calendar-remaining")).toHaveCount(0);
  await expect(page.getByTestId("calendar-year-month")).not.toHaveAttribute("href");

  await addExpenseViaApi(page, groupId, 1500, day);
  await expect(page.getByTestId("calendar-balance")).toContainText("-1,500円", { timeout: 10_000 });
  await expect(page.getByTestId(`calendar-day-amount-${day}`)).toHaveText("1,500");

  await page.goto(`/months/${thisMonth}/budget`);
  await page.waitForURL(`/months/${thisMonth}`);
  const saved = await page.request.put(`/api/groups/${groupId}/months/${thisMonth}/budget`, {
    data: { amount: 1000 },
  });
  expect(saved.status()).toBe(409);
});

test("管理者が切り替えると全員の表示が変わり、記録と残高は変わらない", async ({ page, browser }) => {
  await signupAndLogin(page, uniqueLoginId("sw-a"), "管理の人");
  await createWithoutBudget(page, "切り替えの会");
  const groupId = await groupIdOnCalendar(page);
  await addExpenseViaApi(page, groupId, 2000, day);
  const invite = await (await page.request.post(`/api/groups/${groupId}/invite`)).json();

  const member = await (await browser.newContext()).newPage();
  await signupAndLogin(member, uniqueLoginId("sw-b"), "一般の人");
  await acceptInvite(member, new URL(invite.inviteUrl).pathname);
  await member.waitForURL(`/months/${thisMonth}`);

  await member.goto("/members");
  await expect(member.getByTestId("budget-use-state")).toContainText("使わない");
  await expect(member.getByTestId("budget-use-toggle")).toHaveCount(0);
  await member.goto(`/months/${thisMonth}`);

  // 一度も予算を決めていないので、使うと決定画面になる
  await page.goto("/members");
  await page.waitForLoadState("networkidle");
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByTestId("budget-use-toggle").click();
  await expect(page.getByTestId("budget-use-state")).toHaveText("月の予算: 使う");
  await page.goto("/");
  await page.waitForURL(`/months/${thisMonth}/budget`);
  await page.getByTestId("budget-form-amount").fill("10000");
  await page.getByTestId("budget-form-submit").click();
  await page.waitForURL(`/months/${thisMonth}`);
  await expect(page.getByTestId("calendar-remaining")).toContainText("8,000円");
  await expect(member.getByTestId("calendar-remaining")).toContainText("8,000円", { timeout: 10_000 });

  // やめて、同じ月のうちに戻すと、予算はそのまま
  await page.goto("/members");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("budget-use-toggle").click();
  await expect(page.getByTestId("budget-use-state")).toContainText("使わない");
  await expect(member.getByTestId("calendar-remaining")).toHaveCount(0, { timeout: 10_000 });
  await expect(member.getByTestId("calendar-balance")).toContainText("-2,000円");
  await page.getByTestId("budget-use-toggle").click();
  await expect(page.getByTestId("budget-use-state")).toHaveText("月の予算: 使う");
  await page.goto(`/months/${thisMonth}`);
  await expect(page.getByTestId("calendar-remaining")).toContainText("8,000円");
});
