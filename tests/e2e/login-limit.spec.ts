import { expect, test, type Page } from "@playwright/test";

import { appSignup, expectError } from "./api-helpers";
import { gotoForInput, PASSWORD } from "./helpers";

// 020 US1: 制限は接続元ごとで、他人の失敗で本人が締め出されない
const randomIp = () => `10.${[1, 2, 3].map(() => Math.floor(Math.random() * 256)).join(".")}`;

async function submitLogin(page: Page, loginId: string) {
  await gotoForInput(page, "/login");
  await page.getByTestId("login-loginid").fill(loginId);
  await page.getByTestId("login-password").fill(PASSWORD);
  await page.getByTestId("login-submit").click();
}

test("失敗した接続元だけが止まり、別の接続元の本人はログインできる", async ({ browser, request }) => {
  const user = await appSignup(request, "limit");
  const attacker = { "x-forwarded-for": randomIp() };
  const attempt = (password: string) =>
    request.post("/api/v1/auth/login", {
      headers: attacker,
      data: { loginId: user.loginId, password },
    });

  for (let i = 0; i < 10; i++) {
    await expectError(await attempt("wrong-password"), 401, "invalid_credentials");
  }
  await expectError(await attempt(PASSWORD), 429, "rate_limited");

  // Web版の画面からのログインにも、接続元が伝わる
  const blocked = await browser.newContext({ extraHTTPHeaders: attacker });
  const blockedPage = await blocked.newPage();
  await submitLogin(blockedPage, user.loginId);
  await expect(blockedPage.getByText(/回数の上限/)).toBeVisible();

  const owner = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": randomIp() },
  });
  const ownerPage = await owner.newPage();
  await submitLogin(ownerPage, user.loginId);
  await ownerPage.waitForURL((url) => url.pathname !== "/login");

  await blocked.close();
  await owner.close();
});
