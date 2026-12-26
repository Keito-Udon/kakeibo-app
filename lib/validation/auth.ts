import { z } from "zod";

import { countChars } from "@/lib/text";

export const DISPLAY_NAME_MAX_CHARS = 50;

const LOGIN_ID_MESSAGE = "ログインIDは半角の英数字と_と@で4〜20文字にしてください";
const NICKNAME_MESSAGE = `ニックネームは1〜${DISPLAY_NAME_MAX_CHARS}文字にしてください`;

// 大文字と小文字は区別しないので、小文字にそろえて保存・照合する（006 FR-003）
export function normalizeLoginId(loginId: string): string {
  return loginId.trim().toLowerCase();
}

const loginIdSchema = z
  .string({ message: LOGIN_ID_MESSAGE })
  .regex(/^[A-Za-z0-9_@]{4,20}$/, { message: LOGIN_ID_MESSAGE })
  .transform(normalizeLoginId);

const passwordSchema = z
  .string({ message: "パスワードを入力してください" })
  .min(8, { message: "パスワードは8文字以上にしてください" })
  // bcrypt は72バイトより後ろを無視する
  .refine((p) => new TextEncoder().encode(p).length <= 72, { message: "パスワードが長すぎます" });

export const signupSchema = z.object({
  loginId: loginIdSchema,
  password: passwordSchema,
  displayName: z
    .string({ message: NICKNAME_MESSAGE })
    .trim()
    .refine((n) => countChars(n) >= 1 && countChars(n) <= DISPLAY_NAME_MAX_CHARS, {
      message: NICKNAME_MESSAGE,
    }),
});

export const resetPasswordSchema = z.object({
  loginId: z.string({ message: LOGIN_ID_MESSAGE }).min(1).max(100).transform(normalizeLoginId),
  recoveryCode: z.string({ message: "復旧コードを入力してください" }).min(1).max(100),
  password: passwordSchema,
});

export const reissueSchema = z.object({
  password: z.string({ message: "パスワードを入力してください" }).min(1).max(200),
});

// 画面にそのまま出す、最初の1件の文（006 FR-007）
export function firstError(error: z.ZodError): string {
  return error.issues[0].message;
}

export type SignupInput = z.infer<typeof signupSchema>;
