"use server";

import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { selectGroup } from "@/lib/groups";
import {
  getInviteInfo,
  GroupFullError,
  InviteNotFoundError,
  joinGroupByToken,
} from "@/lib/invites";
import { safeNextPath } from "@/lib/safe-next";

// 「参加する」「カレンダーを開く」（011 FR-001）
export async function inviteAction(formData: FormData) {
  const token = String(formData.get("token"));
  const path = safeNextPath(`/invite/${token}`);
  const session = await auth();
  if (!session) {
    redirect(path === "/" ? "/login" : `/login?next=${encodeURIComponent(path)}`);
  }

  if (formData.get("intent") === "open") {
    const info = await getInviteInfo(token, session.user.id);
    if (info?.isMember) {
      await selectGroup(session.user.id, info.groupId);
      redirect("/");
    }
    redirect(path);
  }

  try {
    await joinGroupByToken(session.user.id, token);
  } catch (error) {
    // 画面を開き直すと、使えない理由が表示される
    if (error instanceof InviteNotFoundError || error instanceof GroupFullError) {
      redirect(path);
    }
    throw error;
  }
  redirect("/");
}
