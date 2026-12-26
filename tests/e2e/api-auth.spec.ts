import { expect, test } from "@playwright/test";

import { appSignup, expectError } from "./api-helpers";
import { PASSWORD, signupAndLogin, uniqueLoginId } from "./helpers";

test("アプリで登録、ログイン、更新、ログアウトができる", async ({ request }) => {
  const user = await appSignup(request, "apia", "はなこ");
  expect(user.recoveryCode).toBeTruthy();

  const me = await request.get("/api/v1/me", { headers: user.headers });
  expect(await me.json()).toMatchObject({ loginId: user.loginId.toLowerCase(), displayName: "はなこ" });
  await expectError(await request.get("/api/v1/me"), 401, "unauthorized");

  const login = await request.post("/api/v1/auth/login", {
    data: { loginId: user.loginId, password: PASSWORD },
  });
  expect(login.status()).toBe(200);
  const second = await login.json();
  const secondHeaders = { Authorization: `Bearer ${second.accessToken}` };

  const refreshed = await request.post("/api/v1/auth/refresh", {
    data: { refreshToken: user.refreshToken },
  });
  expect(refreshed.status()).toBe(200);
  const next = await refreshed.json();
  await expectError(await request.get("/api/v1/me", { headers: user.headers }), 401, "unauthorized");
  const nextHeaders = { Authorization: `Bearer ${next.accessToken}` };
  expect((await request.get("/api/v1/me", { headers: nextHeaders })).status()).toBe(200);

  const logout = await request.post("/api/v1/auth/logout", {
    data: { refreshToken: next.refreshToken },
  });
  expect(logout.status()).toBe(204);
  await expectError(await request.get("/api/v1/me", { headers: nextHeaders }), 401, "unauthorized");
  expect((await request.get("/api/v1/me", { headers: secondHeaders })).status()).toBe(200);
});

test("Web版で作ったアカウントでログインでき、再設定で全部の端末が無効になる", async ({
  page,
  request,
}) => {
  const loginId = uniqueLoginId("apib");
  const recoveryCode = await signupAndLogin(page, loginId, "はなこ");
  const login = await request.post("/api/v1/auth/login", {
    data: { loginId, password: PASSWORD },
  });
  const tokens = await login.json();

  const reset = await request.post("/api/v1/auth/password-reset", {
    data: { loginId, recoveryCode, password: "newpassword123" },
  });
  expect(reset.status()).toBe(200);
  expect((await reset.json()).recoveryCode).toBeTruthy();

  const headers = { Authorization: `Bearer ${tokens.accessToken}` };
  await expectError(await request.get("/api/v1/me", { headers }), 401, "unauthorized");
  await expectError(
    await request.post("/api/v1/auth/refresh", { data: { refreshToken: tokens.refreshToken } }),
    401,
    "unauthorized",
  );
});

test("違うパスワードは断り、回数制限はWeb版と合わせて数える", async ({ page, request }) => {
  const user = await appSignup(request, "apic");
  const attempt = (password: string) =>
    request.post("/api/v1/auth/login", { data: { loginId: user.loginId, password } });

  for (let i = 0; i < 10; i++) {
    await expectError(await attempt("wrong-password"), 401, "invalid_credentials");
  }
  await expectError(await attempt(PASSWORD), 429, "rate_limited");

  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("login-loginid").fill(user.loginId);
  await page.getByTestId("login-password").fill(PASSWORD);
  await page.getByTestId("login-submit").click();
  await expect(page.getByText(/回数の上限/)).toBeVisible();
});
