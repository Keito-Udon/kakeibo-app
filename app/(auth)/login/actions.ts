"use server";

import { AuthError, CredentialsSignin } from "next-auth";

import { signIn } from "@/lib/auth";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/safe-next";

export async function loginAction(_prevState: string | null, formData: FormData) {
  try {
    await signIn("credentials", {
      loginId: formData.get("loginId"),
      password: formData.get("password"),
      // 画面の値は書き換えられるので、ここでも確かめる（011 FR-004）
      redirectTo: safeNextPath(formData.get("next")),
    });
    return null;
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === "rate_limited") {
      return RATE_LIMIT_MESSAGE;
    }
    if (error instanceof AuthError) {
      return "ログインIDまたはパスワードが違います";
    }
    throw error;
  }
}
