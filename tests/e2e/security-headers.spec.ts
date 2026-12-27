import { expect, test } from "@playwright/test";

// 020 US3: すべての画面と返事に、守りの指定が付く
for (const path of ["/login", "/signup", "/api/v1/me", "/invite/unknown-token"]) {
  test(`${path} に守りの指定が付く`, async ({ request }) => {
    const headers = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("same-origin");
  });
}
