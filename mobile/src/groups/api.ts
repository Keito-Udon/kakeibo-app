// グループと招待の窓口（014の /api/v1）。画面の部品は使わない
import type { Client } from "../api/client";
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

export async function createGroup(client: Client, name: string, useBudget: boolean) {
  if (!name.trim()) throw new InputError("グループ名を入力してください");
  await client.request("POST", "/groups", { name, useBudget });
}
