// メンバーの管理とアカウントの窓口（014の /api/v1）。画面の部品は使わない
import type { Client } from "../api/client";
import { InputError } from "../auth/session";
import type { Group } from "../groups/api";

export type Role = Group["role"];
export type Member = { userId: string; displayName: string; role: Role };
export type Members = { group: Group; myId: string; members: Member[] };

export async function loadDeletionPreview(client: Client) {
  const { groups } = await client.request<{ groups: { id: string; name: string }[] }>(
    "GET",
    "/me/deletion-preview",
  );
  return groups;
}

export async function loadMembers(client: Client, groupId: string): Promise<Members> {
  const [me, group, { members }] = await Promise.all([
    client.request<{ id: string }>("GET", "/me"),
    client.request<Group>("GET", `/groups/${groupId}`),
    client.request<{ members: Member[] }>("GET", `/groups/${groupId}/members`),
  ]);
  return { group, myId: me.id, members };
}

const memberPath = (groupId: string, userId: string) => `/groups/${groupId}/members/${userId}`;

// 自分1人の場合は、記録ごと消えることを確認した後に付ける（018 research.md #3）
export async function leaveGroup(client: Client, groupId: string, myId: string, alone: boolean) {
  const query = alone ? "?confirmDelete=true" : "";
  await client.request("DELETE", `${memberPath(groupId, myId)}${query}`);
}

export async function removeMember(client: Client, groupId: string, userId: string) {
  await client.request("DELETE", memberPath(groupId, userId));
}

export async function setRole(client: Client, groupId: string, userId: string, role: Role) {
  await client.request("PATCH", memberPath(groupId, userId), { role });
}

export async function setUseBudget(client: Client, groupId: string, useBudget: boolean) {
  await client.request("PATCH", `/groups/${groupId}`, { useBudget });
}

export async function reissueRecoveryCode(client: Client, password: string): Promise<string> {
  if (!password) throw new InputError("パスワードを入力してください");
  const { recoveryCode } = await client.request<{ recoveryCode: string }>(
    "POST",
    "/me/recovery-code",
    { password },
  );
  return recoveryCode;
}
