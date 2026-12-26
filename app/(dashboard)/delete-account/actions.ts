"use server";

import { redirect } from "next/navigation";

import { deleteAccount } from "@/lib/account-deletion";
import { auth, signOut } from "@/lib/auth";
import { limiters, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { firstError, reissueSchema as passwordConfirmSchema } from "@/lib/validation/auth";

export async function deleteAccountAction(_prevState: string | null, formData: FormData) {
  // 削除するのは、ログインしている本人だけ（007 FR-005）
  const session = await auth();
  if (!session) {
    redirect("/login");
  }
  const userId = session.user.id;

  const parsed = passwordConfirmSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) {
    return firstError(parsed.error);
  }
  if (!limiters.confirm.take(userId)) {
    return RATE_LIMIT_MESSAGE;
  }
  if (!(await deleteAccount(userId, parsed.data.password))) {
    return "パスワードが違います";
  }

  limiters.confirm.reset(userId);
  await signOut({ redirectTo: "/login?deleted=1" });
  return null;
}
