import { describe, expect, it } from "vitest";

import { firstError, resetPasswordSchema, signupSchema } from "@/lib/validation/auth";

const valid = { loginId: "Taro_01", password: "kakeibo-test-9x", displayName: "太郎" };

function errorFor(override: Partial<typeof valid>) {
  const result = signupSchema.safeParse({ ...valid, ...override });
  return result.success ? null : firstError(result.error);
}

describe("signup input", () => {
  it("accepts valid input and lowercases the login ID", () => {
    expect(signupSchema.parse(valid).loginId).toBe("taro_01");
  });

  it("allows @ in the login ID", () => {
    expect(signupSchema.parse({ ...valid, loginId: "Taro@Home" }).loginId).toBe("taro@home");
  });

  it.each(["abc", "a".repeat(21), "taro.yamada", "たろう"])("rejects login ID %s", (loginId) => {
    expect(errorFor({ loginId })).toBe("ログインIDは半角の英数字と_と@で4〜20文字にしてください");
  });

  it("rejects a short or too long password", () => {
    expect(errorFor({ password: "1234567" })).toBe("パスワードは8文字以上にしてください");
    expect(errorFor({ password: "あ".repeat(25) })).toBe("パスワードが長すぎます");
  });

  it("requires a nickname of 1 to 50 characters", () => {
    const message = "ニックネームは1〜50文字にしてください";
    expect(errorFor({ displayName: "   " })).toBe(message);
    expect(errorFor({ displayName: "あ".repeat(51) })).toBe(message);
    expect(errorFor({ displayName: "😀".repeat(50) })).toBeNull();
  });
});

// 020 FR-002、research.md #3
describe("weak passwords", () => {
  const message = "推測されやすいパスワードです。別のものにしてください";

  it.each(["password123", "PassWord123", "12345678", "qwertyuiop", "aaaaaaaa", "ああああああああ"])(
    "rejects %s at signup and reset",
    (password) => {
      expect(errorFor({ password })).toBe(message);
      const reset = resetPasswordSchema.safeParse({ loginId: "taro_01", recoveryCode: "x", password });
      expect(reset.success ? null : firstError(reset.error)).toBe(message);
    },
  );

  it("rejects a password equal to the login ID, ignoring case", () => {
    expect(errorFor({ loginId: "Hanako_2026", password: "hanako_2026" })).toBe(message);
    const reset = resetPasswordSchema.safeParse({
      loginId: "Hanako_2026",
      recoveryCode: "x",
      password: "HANAKO_2026",
    });
    expect(reset.success).toBe(false);
  });
});
