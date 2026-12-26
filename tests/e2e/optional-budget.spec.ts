import { test, expect, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import { addExpenseViaApi, groupIdOnCalendar, signupAndLogin, uniqueLoginId } from "./helpers";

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
