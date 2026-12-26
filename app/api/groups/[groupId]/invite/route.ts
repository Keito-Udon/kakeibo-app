import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { getAppOrigin } from "@/lib/app-url";
import {
  getActiveInvite,
  InviteForbiddenError,
  issueInvite,
  revokeInvite,
} from "@/lib/invites";

type Context = { params: Promise<{ groupId: string }> };

// ログインと権限の確認の失敗を、共通の応答にする
async function handle(
  { params }: Context,
  run: (userId: string, groupId: string) => Promise<NextResponse>,
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { groupId } = await params;
  try {
    return await run(session.user.id, groupId);
  } catch (error) {
    if (error instanceof InviteForbiddenError) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    throw error;
  }
}

const toInvite = (request: Request, token: string) => ({
  token,
  inviteUrl: `${getAppOrigin(request)}/invite/${token}`,
});

// 今の有効なリンク（011 FR-012）
export function GET(request: Request, context: Context) {
  return handle(context, async (userId, groupId) => {
    const token = await getActiveInvite(userId, groupId);
    return NextResponse.json({ invite: token ? toInvite(request, token) : null });
  });
}

// 発行。{ reissue: true } は管理者だけで、前のリンクを無効にして作り直す
export function POST(request: Request, context: Context) {
  return handle(context, async (userId, groupId) => {
    const body = await request.json().catch(() => null);
    const { token, created } = await issueInvite(userId, groupId, {
      reissue: body?.reissue === true,
    });
    return NextResponse.json(toInvite(request, token), { status: created ? 201 : 200 });
  });
}

export function DELETE(_request: Request, context: Context) {
  return handle(context, async (userId, groupId) => {
    await revokeInvite(userId, groupId);
    return new NextResponse(null, { status: 204 });
  });
}
