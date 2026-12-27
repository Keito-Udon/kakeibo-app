// グループと招待の窓口（014の /api/v1）。画面の部品は使わない
import { ApiError, type Client } from "../api/client";
import { InputError } from "../auth/session";

export type Group = { id: string; name: string; role: "ADMIN" | "MEMBER"; useBudget: boolean };
export type Home = { displayName: string; groups: Group[]; current: Group | null };

export async function loadHome(client: Client): Promise<Home> {
  const [me, { groups }] = await Promise.all([
    client.request<{ displayName: string; selectedGroupId: string | null }>("GET", "/me"),
    client.request<{ groups: Group[] }>("GET", "/groups"),
  ]);
  // Web版と同じく、選んでいなければ参加が最も早いグループを出す
  const current = groups.find(({ id }) => id === me.selectedGroupId) ?? groups[0] ?? null;
  return { displayName: me.displayName, groups, current };
}

export type Invite = { token: string; inviteUrl: string };
export type InvitePreview = { groupName: string; isMember: boolean; isFull: boolean };

export const UNUSABLE_INVITE =
  "この招待リンクは使えません。グループの人に新しいリンクをもらってください";

export async function createGroup(client: Client, name: string, useBudget: boolean) {
  if (!name.trim()) throw new InputError("グループ名を入力してください");
  await client.request("POST", "/groups", { name, useBudget });
}

const invitePath = (groupId: string) => `/groups/${groupId}/invite`;

export async function getInvite(client: Client, groupId: string): Promise<Invite | null> {
  const { invite } = await client.request<{ invite: Invite | null }>("GET", invitePath(groupId));
  return invite;
}

// 有効なリンクがあれば同じものが返る。reissue は管理者だけで、作り直す
export function issueInvite(client: Client, groupId: string, reissue = false): Promise<Invite> {
  return client.request<Invite>("POST", invitePath(groupId), { reissue });
}

export async function revokeInvite(client: Client, groupId: string) {
  await client.request("DELETE", invitePath(groupId));
}

// 使えないリンクは、次の行動も伝える
const unusable = (error: unknown): never => {
  if (error instanceof ApiError && error.status === 404) throw new InputError(UNUSABLE_INVITE);
  throw error;
};

export function previewInvite(client: Client, token: string): Promise<InvitePreview> {
  return client.request<InvitePreview>("GET", `/invites/${token}`).catch(unusable);
}

export async function joinGroup(client: Client, token: string) {
  await client.request("POST", `/invites/${token}/accept`).catch(unusable);
}

export async function selectGroup(client: Client, groupId: string) {
  await client.request("PUT", "/me/selected-group", { groupId });
}
