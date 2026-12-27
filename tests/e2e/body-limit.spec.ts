import { expect, test } from "@playwright/test";

import { appSignup, expectError } from "./api-helpers";
import { PASSWORD } from "./helpers";

// 020 US4: 100KBを超える送信は、処理せずに断る
const big = "x".repeat(200 * 1024);

test("窓口とログインの窓口は、大きすぎる送信を413で断る", async ({ request }) => {
  await expectError(
    await request.post("/api/v1/auth/login", { data: { loginId: big, password: "x" } }),
    413,
    "too_large",
  );
  const auth = await request.post("/api/auth/callback/credentials", {
    form: { loginId: big, password: "x" },
    maxRedirects: 0,
  });
  expect(auth.status()).toBe(413);
});

test("ログインの窓口は、ふだんの大きさの送信を今までどおり受け付ける", async ({ request }) => {
  const user = await appSignup(request, "body");
  const { csrfToken } = await (await request.get("/api/auth/csrf")).json();
  await request.post("/api/auth/callback/credentials", {
    form: { csrfToken, loginId: user.loginId, password: PASSWORD },
    maxRedirects: 0,
  });
  const session = await (await request.get("/api/auth/session")).json();
  expect(session.user.id).toBeTruthy();
});
