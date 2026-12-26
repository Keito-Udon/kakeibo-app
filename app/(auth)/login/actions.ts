"use server";

import { AuthError, CredentialsSignin } from "next-auth";

import { signIn } from "@/lib/auth";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

export async function loginAction(_prevState: string | null, formData: FormData) {
  try {
    await signIn("credentials", {
      loginId: formData.get("loginId"),
      password: formData.get("password"),
      redirectTo: "/",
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
