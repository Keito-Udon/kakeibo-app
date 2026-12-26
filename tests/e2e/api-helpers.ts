import { expect, type APIRequestContext } from "@playwright/test";

import { PASSWORD, uniqueLoginId } from "./helpers";

// アプリ向けの操作を、画面を使わずに呼ぶ
export async function appSignup(request: APIRequestContext, prefix: string, displayName = prefix) {
  const loginId = uniqueLoginId(prefix);
  const response = await request.post("/api/v1/auth/signup", {
    data: { loginId, password: PASSWORD, displayName },
  });
  expect(response.status()).toBe(201);
  const body = await response.json();
  return {
    loginId,
    recoveryCode: body.recoveryCode as string,
    accessToken: body.accessToken as string,
    refreshToken: body.refreshToken as string,
    headers: { Authorization: `Bearer ${body.accessToken}` },
  };
}

export async function expectError(
  response: { status(): number; json(): Promise<unknown> },
  status: number,
  code: string,
) {
  expect(response.status()).toBe(status);
  expect(await response.json()).toMatchObject({ error: { code, message: expect.any(String) } });
}
