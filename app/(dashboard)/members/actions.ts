"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { leaveGroup, MemberError, removeMember, setBudgetUse, setRole } from "@/lib/members";

export type MemberActionState = { error?: string; message?: string } | null;

// どの操作かは、フォームの intent で受け取る。権限は lib/members.ts が毎回確認する（008 FR-013）
export async function memberAction(
  _prevState: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }
  const userId = session.user.id;
  const intent = String(formData.get("intent"));
  const groupId = String(formData.get("groupId"));
  const targetId = String(formData.get("targetId"));
  let message: string | undefined;

  try {
    if (intent === "leave") {
      await leaveGroup(userId, groupId, {
        confirmDelete: formData.get("confirmDelete") === "1",
      });
    } else if (intent === "promote" || intent === "demote") {
      await setRole(userId, groupId, targetId, intent === "promote" ? "ADMIN" : "MEMBER");
    } else if (intent === "budget") {
      await setBudgetUse(userId, groupId, formData.get("useBudget") === "1");
    } else if (intent === "remove") {
      if (await removeMember(userId, groupId, targetId)) {
        message = "除外して、招待リンクを無効にしました。招待する場合は、発行し直してください";
      }
    }
  } catch (error) {
    if (!(error instanceof MemberError)) throw error;
    revalidatePath("/members");
    return { error: error.message };
  }

  if (intent === "leave") {
    redirect("/");
  }
  revalidatePath("/members");
  return message ? { message } : null;
}
