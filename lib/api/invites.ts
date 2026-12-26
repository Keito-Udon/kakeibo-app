import { requireRole } from "@/lib/api/access";
import { notFound, unauthorized } from "@/lib/api/error";
import { bearerToken, readJson, type Input, type Reply, type UserInput } from "@/lib/api/route";
import { authenticateAccess } from "@/lib/app-session";
import { getAppOrigin } from "@/lib/app-url";
import {
  getActiveInvite,
  getInviteInfo,
  issueInvite,
  joinGroupByToken,
  revokeInvite,
} from "@/lib/invites";

type GroupParams = { groupId: string };
type TokenParams = { token: string };

const toInvite = (request: Request, token: string) => ({
  token,
  inviteUrl: `${getAppOrigin(request)}/invite/${token}`,
});

// 今の有効なリンク（011 FR-012）
export async function getInvite({ request, userId, params }: UserInput<GroupParams>): Promise<Reply> {
  const token = await getActiveInvite(userId, params.groupId);
  return { data: { invite: token ? toInvite(request, token) : null } };
}

// 発行。{ reissue: true } は管理者だけで、前のリンクを無効にして作り直す
export async function createInvite({
  request,
  userId,
  params,
}: UserInput<GroupParams>): Promise<Reply> {
  const body = await readJson(request);
  const { token, created } = await issueInvite(userId, params.groupId, {
    reissue: body.reissue === true,
  });
  return { status: created ? 201 : 200, data: toInvite(request, token) };
}

export async function deleteInvite({ userId, params }: UserInput<GroupParams>): Promise<Reply> {
  await revokeInvite(userId, params.groupId);
  return { status: 204 };
}

// アプリ向け: 所属していない人には、招待の権限ではなく「メンバーではない」と返す
const forMember =
  (run: (input: UserInput<GroupParams>) => Promise<Reply>) =>
  async (input: UserInput<GroupParams>) => {
    await requireRole(input.userId, input.params.groupId);
    return run(input);
  };

export const getInviteForApp = forMember(getInvite);
export const createInviteForApp = forMember(createInvite);
export const deleteInviteForApp = forMember(deleteInvite);

// 参加する前の確認。ログインしていなくても呼べる（011 FR-002）
export async function getInvitePreview({ request, params }: Input<TokenParams>): Promise<Reply> {
  const token = bearerToken(request);
  const userId = token ? await authenticateAccess(token) : null;
  // 期限切れの鍵は、アプリが更新してやり直せるように断る
  if (token && !userId) throw unauthorized();

  const info = await getInviteInfo(params.token, userId);
  if (!info) throw notFound("この招待リンクは使えません");
  const { groupName, isMember, isFull } = info;
  return { data: { groupName, isMember, isFull } };
}

export async function acceptInviteOperation({
  userId,
  params,
}: UserInput<TokenParams>): Promise<Reply> {
  return { data: { groupId: await joinGroupByToken(userId, params.token) } };
}
