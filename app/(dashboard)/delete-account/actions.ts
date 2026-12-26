"use server";

import { redirect } from "next/navigation";

import { deleteWithPassword } from "@/lib/api/account";
import { ApiError } from "@/lib/api/error";
import { auth, signOut } from "@/lib/auth";

export async function deleteAccountAction(_prevState: string | null, formData: FormData) {
  // 削除するのは、ログインしている本人だけ（007 FR-005）
  const session = await auth();
  if (!session) {
    redirect("/login");
  }
  const userId = session.user.id;

  try {
    await deleteWithPassword(userId, { password: formData.get("password") });
  } catch (error) {
    // 画面にそのまま出す理由（パスワード違い、回数制限など）
    if (error instanceof ApiError) return error.message;
    throw error;
  }

  await signOut({ redirectTo: "/login?deleted=1" });
  return null;
}
