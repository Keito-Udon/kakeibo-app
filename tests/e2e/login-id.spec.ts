import { test, expect } from "@playwright/test";

import { gotoForInput, login, PASSWORD, signup, uniqueLoginId } from "./helpers";

// 006 US1: ログインIDで登録してログインする

test("登録すると復旧コードが表示され、IDを大文字で入れてもログインできる", async ({ browser }) => {
  const loginId = uniqueLoginId("idlogin");

  const page = await (await browser.newContext()).newPage();
  const code = await signup(page, loginId, "ID太郎");
  expect(code).toMatch(/^([0-9A-Z]{4}-){3}[0-9A-Z]{4}$/);
  await page.getByTestId("recovery-continue").click();
  await expect(page.getByTestId("create-group-name")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await login(other, loginId.toUpperCase());
  await expect(other.getByTestId("create-group-name")).toBeVisible();
});

test("登録画面にメールの欄はなく、重複と入力の誤りを日本語で表示する", async ({ browser }) => {
  const loginId = uniqueLoginId("dup");
  const first = await (await browser.newContext()).newPage();
  await signup(first, loginId, "先の人");

  const page = await (await browser.newContext()).newPage();
  await gotoForInput(page, "/signup");
  await expect(page.locator('input[type="email"]')).toHaveCount(0);

  await page.getByTestId("signup-displayname").fill("後の人");
  await page.getByTestId("signup-loginid").fill(loginId.toUpperCase());
  await page.getByTestId("signup-password").fill(PASSWORD);
  await page.getByTestId("signup-submit").click();
  await expect(page.getByTestId("signup-error")).toHaveText("このログインIDは使われています");

  await page.getByTestId("signup-loginid").fill("ab");
  await page.getByTestId("signup-submit").click();
  await expect(page.getByTestId("signup-error")).toHaveText(
    "ログインIDは半角の英数字と_と@で4〜20文字にしてください",
  );
  await expect(page.getByTestId("signup-displayname")).toHaveValue("後の人");
});

test("10回失敗すると、正しいパスワードでもログインを受け付けない", async ({ browser }) => {
  const loginId = uniqueLoginId("lock");
  const owner = await (await browser.newContext()).newPage();
  await signup(owner, loginId, "制限太郎");

  const page = await (await browser.newContext()).newPage();
  await gotoForInput(page, "/login");
  const submit = async (password: string) => {
    await page.getByTestId("login-loginid").fill(loginId);
    await page.getByTestId("login-password").fill(password);
    await page.getByTestId("login-submit").click();
    await expect(page.getByTestId("login-submit")).toBeEnabled();
  };

  await submit("wrong-password");
  await expect(page.getByTestId("login-error")).toHaveText("ログインIDまたはパスワードが違います");
  for (let i = 0; i < 9; i++) await submit("wrong-password");
  await submit(PASSWORD);
  await expect(page.getByTestId("login-error")).toContainText("回数の上限に達しました");
  expect(new URL(page.url()).pathname).toBe("/login");
});
