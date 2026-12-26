import { test, expect } from "@playwright/test";

import { createGroupWithBudget, PASSWORD, signupAndLogin, uniqueLoginId } from "./helpers";

// 006 US3: ログイン中に復旧コードを作り直す

test("メニューから復旧コードを作り直すと、古いコードは使えなくなる", async ({ browser }) => {
  const loginId = uniqueLoginId("reissue");
  const page = await (await browser.newContext()).newPage();
  const oldCode = await signupAndLogin(page, loginId, "作り直し太郎");
  await createGroupWithBudget(page, "作り直し", 10000);

  await page.getByTestId("header-menu-button").click();
  await page.getByTestId("header-menu-recovery-code").click();
  await page.waitForURL("/recovery-code");
  await page.waitForLoadState("networkidle");

  await page.getByTestId("reissue-password").fill("wrong-password");
  await page.getByTestId("reissue-submit").click();
  await expect(page.getByTestId("reissue-error")).toHaveText("パスワードが違います");

  await page.getByTestId("reissue-password").fill(PASSWORD);
  await page.getByTestId("reissue-submit").click();
  await expect(page.getByTestId("recovery-code")).toBeVisible();
  const newCode = await page.getByTestId("recovery-code").innerText();
  expect(newCode).not.toBe(oldCode);

  const reset = async (recoveryCode: string) =>
    (
      await page.request.post("/api/auth/reset-password", {
        data: { loginId, recoveryCode, password: "new-password-1" },
      })
    ).status();
  expect(await reset(oldCode)).toBe(401);
  expect(await reset(newCode)).toBe(200);
});
