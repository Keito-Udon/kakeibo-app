import { expect, test, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import { createGroupWithBudget, gotoForInput, signupAndLogin, uniqueLoginId } from "./helpers";

// 020 US4: 作成の上限にかかった理由が、Web版の画面にも出る。429の返事は差し込む
const MESSAGE = "回数の上限に達しました。時間をおいて、もう一度お試しください";

const reject = (page: Page, url: string) =>
  page.route(url, (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 429, json: { error: MESSAGE } })
      : route.continue(),
  );

test("グループ、支出、入金の画面に、上限の文が出る", async ({ page }) => {
  await signupAndLogin(page, uniqueLoginId("lim"), "はなこ");

  await reject(page, "**/api/groups");
  await page.getByTestId("create-group-name").fill("家");
  await page.getByTestId("create-group-submit").click();
  await expect(page.getByText(MESSAGE)).toBeVisible();
  await page.unroute("**/api/groups");
  await gotoForInput(page, "/");
  await createGroupWithBudget(page, "家", 10000);

  await reject(page, "**/api/groups/*/expenses");
  await gotoForInput(page, `/expenses/new?date=${currentYearMonthJst()}-01`);
  await page.getByTestId("expense-form-amount").fill("100");
  await page.getByTestId("expense-form-title").fill("米");
  await page.getByTestId("expense-form-submit").click();
  await expect(page.getByText(MESSAGE)).toBeVisible();

  await reject(page, "**/api/groups/*/deposits");
  await gotoForInput(page, "/deposits/new");
  await page.getByTestId("deposit-form-amount").fill("100");
  await page.getByTestId("deposit-form-submit").click();
  await expect(page.getByText(MESSAGE)).toBeVisible();
});
