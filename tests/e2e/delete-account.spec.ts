import { test, expect, type Page } from "@playwright/test";

import {
  createGroupWithBudget,
  gotoForInput,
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
