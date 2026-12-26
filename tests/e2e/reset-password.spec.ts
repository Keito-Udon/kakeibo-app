import { test, expect } from "@playwright/test";

import { gotoForInput, signupAndLogin, uniqueLoginId } from "./helpers";

// 006 US2: 復旧コードでパスワードを再設定する

const NEW_PASSWORD = "new-password-1";

test("復旧コードで再設定すると、他の端末はログアウトされ、コードは一度しか使えない", async ({
  browser,
}) => {
  const loginId = uniqueLoginId("reset");

  const oldDevice = await (await browser.newContext()).newPage();
  const recoveryCode = await signupAndLogin(oldDevice, loginId, "再設定太郎");

  const page = await (await browser.newContext()).newPage();
  await gotoForInput(page, "/login");
  await page.getByTestId("login-reset-link").click();
  await page.waitForURL("/reset-password");
  await page.waitForLoadState("networkidle");

  const submit = async (id: string, code: string) => {
    await page.getByTestId("reset-loginid").fill(id);
    await page.getByTestId("reset-code").fill(code);
    await page.getByTestId("reset-password").fill(NEW_PASSWORD);
    await page.getByTestId("reset-submit").click();
  };
  const wrong = "ログインIDまたは復旧コードが違います";

  await submit(loginId, "0000-0000-0000-0000");
  await expect(page.getByTestId("reset-error")).toHaveText(wrong);
  await submit(uniqueLoginId("none"), recoveryCode);
  await expect(page.getByTestId("reset-error")).toHaveText(wrong);

  await submit(loginId, recoveryCode.toLowerCase());
  await expect(page.getByTestId("recovery-code")).not.toHaveText(recoveryCode);
  await page.getByTestId("recovery-continue").click();
  await expect(page.getByTestId("create-group-name")).toBeVisible();

  await oldDevice.goto("/");
  await oldDevice.waitForURL("/login");

  const again = await (await browser.newContext()).newPage();
  await gotoForInput(again, "/reset-password");
  await again.getByTestId("reset-loginid").fill(loginId);
  await again.getByTestId("reset-code").fill(recoveryCode);
  await again.getByTestId("reset-password").fill(NEW_PASSWORD);
  await again.getByTestId("reset-submit").click();
  await expect(again.getByTestId("reset-error")).toHaveText(wrong);
});
