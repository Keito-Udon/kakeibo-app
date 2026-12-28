import { expect, test, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
  createGroupWithBudget,
  gotoForInput,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 030: 返事が届かない場合と、通信がない場合
const month = currentYearMonthJst();

async function start(page: Page) {
  await signupAndLogin(page, uniqueLoginId("net"), "はなこ");
  await createGroupWithBudget(page, "通信の家", 10000);
}

// サーバーには届けて、返事だけを捨てる。1回だけ
async function loseReply(page: Page, pattern: string) {
  await page.route(
    pattern,
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
}

test("返事が届かなかった支出は、保存し直しても1件", async ({ page }) => {
  await start(page);
  await gotoForInput(page, `/expenses/new?date=${month}-05`);
  await page.getByTestId("expense-form-amount").fill("100");
  await page.getByTestId("expense-form-title").fill("米");

  await loseReply(page, "**/api/groups/*/expenses");
  await page.getByTestId("expense-form-submit").click();
  await expect(page.getByTestId("expense-form-error")).toContainText("二重には記録されません");
  await expect(page.getByTestId("expense-form-title")).toHaveValue("米");

  await page.getByTestId("expense-form-amount").fill("250");
  await page.getByTestId("expense-form-submit").click();
  await page.waitForURL(`/days/${month}-05`);
  await expect(page.getByTestId("day-expense-item")).toHaveCount(1);
  await expect(page.getByTestId("day-total")).toContainText("250");
});

test("返事が届かなかった入金は、保存し直しても1件", async ({ page }) => {
  await start(page);
  await gotoForInput(page, "/deposits/new");
  await page.getByTestId("deposit-form-amount").fill("500");

  await loseReply(page, "**/api/groups/*/deposits");
  await page.getByTestId("deposit-form-submit").click();
  await expect(page.getByTestId("deposit-form-error")).toContainText("二重には記録されません");

  await page.getByTestId("deposit-form-submit").click();
  await page.waitForURL("/deposits");
  await expect(page.getByTestId("deposit-item")).toHaveCount(1);
});

test("通信が切れると理由が出て、入力は残り、戻れば保存できる", async ({ page, context }) => {
  await start(page);
  await gotoForInput(page, `/expenses/new?date=${month}-06`);
  await page.getByTestId("expense-form-amount").fill("100");
  await page.getByTestId("expense-form-title").fill("米");

  await context.setOffline(true);
  await page.getByTestId("expense-form-submit").click();
  await expect(page.getByTestId("expense-form-error")).toContainText("保存できたか分かりません");
  await expect(page.getByTestId("expense-form-amount")).toHaveValue("100");

  await context.setOffline(false);
  await page.getByTestId("expense-form-submit").click();
  await page.waitForURL(`/days/${month}-06`);
  await expect(page.getByTestId("day-expense-item")).toHaveCount(1);
});

// US2: 表示中に切れても内容は残り、古い可能性が分かる
test("表示中に取得できなくなると、内容を残して再試行を出す", async ({ page }) => {
  await start(page);
  await gotoForInput(page, "/deposits/new");
  await page.getByTestId("deposit-form-amount").fill("500");
  await page.getByTestId("deposit-form-submit").click();
  await page.waitForURL("/deposits");
  await expect(page.getByTestId("deposit-item")).toHaveCount(1);

  await page.route("**/api/groups/*/deposits", (route) => route.abort());
  await expect(page.getByTestId("stale-notice")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("deposit-item")).toHaveCount(1);

  await page.unroute("**/api/groups/*/deposits");
  await page.getByRole("button", { name: "再試行" }).click();
  await expect(page.getByTestId("stale-notice")).toHaveCount(0);
});
