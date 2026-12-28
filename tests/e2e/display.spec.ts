import { expect, test, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
  addExpenseViaApi,
  createGroupWithBudget,
  groupIdOnCalendar,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 029: 小さい画面とダークモード。区切りのない上限の長さの名前と、上限の金額で確認する
test.use({ viewport: { width: 375, height: 667 }, colorScheme: "dark" });

const LONG_NAME = "あ".repeat(50);
const LONG_GROUP = "い".repeat(10);
const MAX_AMOUNT = 50_000_000;

// 横にはみ出すと、横スクロールが必要になる。画面の画像は、指定した場合だけ保存する
async function expectFits(page: Page, path: string, name: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(overflow, `${name} が横にはみ出す`).toBeLessThanOrEqual(0);
  if (process.env.DISPLAY_SHOTS) {
    await page.screenshot({ path: `${process.env.DISPLAY_SHOTS}/${name}.png`, fullPage: true });
  }
}

test("ログイン前の画面が、小さい画面に収まる", async ({ page }) => {
  for (const [path, name] of [
    ["/login", "login"],
    ["/signup", "signup"],
    ["/reset-password", "reset"],
    ["/terms", "terms"],
    ["/privacy", "privacy"],
  ]) {
    await expectFits(page, path, name);
  }
});

test("長い名前と大きい金額でも、画面に収まる", async ({ page }) => {
  const month = currentYearMonthJst();
  await signupAndLogin(page, uniqueLoginId("disp"), LONG_NAME);
  await expectFits(page, "/groups/new", "group-new");
  await createGroupWithBudget(page, LONG_GROUP, MAX_AMOUNT);
  const groupId = await groupIdOnCalendar(page);
  for (let i = 0; i < 2; i++) {
    await addExpenseViaApi(page, groupId, MAX_AMOUNT, `${month}-05`, "う".repeat(50));
  }

  for (const [path, name] of [
    [`/months/${month}`, "calendar"],
    [`/days/${month}-05`, "day"],
    [`/expenses/new?date=${month}-05`, "expense"],
    ["/deposits", "deposits"],
    ["/deposits/new", "deposit"],
    [`/months/${month}/budget`, "budget"],
    [`/months/${month}/members`, "spending"],
    ["/members", "members"],
    ["/groups", "groups"],
    ["/invite-link", "invite"],
    ["/recovery-code", "recovery"],
    ["/delete-account", "delete"],
  ]) {
    await expectFits(page, path, name);
  }

  await page.goto(`/months/${month}`);
  await page.waitForLoadState("networkidle");
  await page.getByTestId("header-menu-button").click();
  // 一覧の最後の項目まで、押せる位置に出せる
  await page.getByTestId("header-menu-logout").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("header-menu-logout")).toBeInViewport();
  if (process.env.DISPLAY_SHOTS) {
    await page.screenshot({ path: `${process.env.DISPLAY_SHOTS}/menu.png` });
  }
});
