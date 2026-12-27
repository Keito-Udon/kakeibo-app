import { describe, expect, it } from "vitest";

import { createClient, type Tokens } from "../../mobile/src/api/client";
import * as account from "../../mobile/src/account/api";
import { createSession } from "../../mobile/src/auth/session";

const tokens: Tokens = {
  accessToken: "access",
  accessExpiresAt: "2026-12-26T00:15:00.000Z",
  refreshToken: "refresh",
  refreshExpiresAt: "2027-01-25T00:00:00.000Z",
};

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const noContent = () => new Response(null, { status: 204 });
const refuse = (status: number, code: string, message: string) =>
  json(status, { error: { code, message } });

function setup(replies: Record<string, () => Response>) {
  let saved: Tokens | null = tokens;
  const calls: string[] = [];
  const bodies: unknown[] = [];
  const client = createClient({
    baseUrl: "http://host",
    fetch: async (url, init) => {
      const call = `${init.method} ${url.replace("http://host/api/v1", "")}`;
      calls.push(call);
      bodies.push(init.body ? JSON.parse(init.body as string) : undefined);
      return replies[call]();
    },
    store: {
      load: async () => saved,
      save: async (next) => void (saved = next),
      clear: async () => void (saved = null),
    },
  });
  const session = createSession({ client, marker: { exists: () => true, create: () => {} } });
  return { client, session, calls, bodies, tokens: () => saved };
}

describe("アカウントの削除（018 US1）", () => {
  it("消えるグループを読む", async () => {
    const groups = [{ id: "g1", name: "家族" }];
    const { client } = setup({ "GET /me/deletion-preview": () => json(200, { groups }) });
    await expect(account.loadDeletionPreview(client)).resolves.toEqual(groups);
  });

  it("削除すると、端末の鍵を消して未ログインになる", async () => {
    const { session, calls, bodies, tokens } = setup({ "DELETE /me": noContent });
    await session.start();
    await session.deleteAccount("password123");
    expect(calls).toEqual(["DELETE /me"]);
    expect(bodies).toEqual([{ password: "password123" }]);
    expect(tokens()).toBeNull();
    expect(session.getState()).toEqual({ status: "signedOut", reason: "アカウントを削除しました" });
  });

  it("パスワードが違えば、ログインしたまま", async () => {
    const { session, tokens: saved } = setup({
      "DELETE /me": () => refuse(403, "wrong_password", "パスワードが違います"),
    });
    await session.start();
    await expect(session.deleteAccount("wrong")).rejects.toThrow("パスワードが違います");
    expect(session.getState()).toEqual({ status: "signedIn" });
    expect(saved()).toEqual(tokens);
  });

  it("空欄は送らない", async () => {
    const { session, calls } = setup({});
    await expect(session.deleteAccount("")).rejects.toThrow("パスワードを入力");
    expect(calls).toEqual([]);
  });
});

const members = [
  { userId: "me", displayName: "はなこ", role: "ADMIN" },
  { userId: "u2", displayName: "太郎", role: "MEMBER" },
];

describe("メンバーの一覧と退出（018 US2）", () => {
  it("グループ、自分、メンバーを読む", async () => {
    const group = { id: "g1", name: "家族", useBudget: true, role: "ADMIN" };
    const { client } = setup({
      "GET /me": () => json(200, { id: "me" }),
      "GET /groups/g1": () => json(200, group),
      "GET /groups/g1/members": () => json(200, { members }),
    });
    await expect(account.loadMembers(client, "g1")).resolves.toEqual({
      group,
      myId: "me",
      members,
    });
  });

  it("他にメンバーがいれば、削除の確認は付けない", async () => {
    const { client, calls } = setup({ "DELETE /groups/g1/members/me": noContent });
    await account.leaveGroup(client, "g1", "me", false);
    expect(calls).toEqual(["DELETE /groups/g1/members/me"]);
  });

  it("自分1人の場合は、記録ごと消すことを付ける", async () => {
    const call = "DELETE /groups/g1/members/me?confirmDelete=true";
    const { client, calls } = setup({ [call]: noContent });
    await account.leaveGroup(client, "g1", "me", true);
    expect(calls).toEqual([call]);
  });

  it("ただ1人の管理者の理由を返す", async () => {
    const { client } = setup({
      "DELETE /groups/g1/members/me": () =>
        refuse(409, "member_rule", "先に他の管理者を指定してください"),
    });
    await expect(account.leaveGroup(client, "g1", "me", false)).rejects.toThrow(
      "先に他の管理者を指定してください",
    );
  });
});

describe("管理者の操作（018 US3）", () => {
  it("役割の変更、除外、予算の切り替え", async () => {
    const { client, calls, bodies } = setup({
      "PATCH /groups/g1/members/u2": noContent,
      "DELETE /groups/g1/members/u2": noContent,
      "PATCH /groups/g1": () => json(200, { useBudget: false }),
    });
    await account.setRole(client, "g1", "u2", "ADMIN");
    await account.removeMember(client, "g1", "u2");
    await account.setUseBudget(client, "g1", false);
    expect(calls).toEqual([
      "PATCH /groups/g1/members/u2",
      "DELETE /groups/g1/members/u2",
      "PATCH /groups/g1",
    ]);
    expect(bodies).toEqual([{ role: "ADMIN" }, undefined, { useBudget: false }]);
  });
});

describe("復旧コードの作り直し（018 US4）", () => {
  it("パスワードを送って、新しいコードを返す", async () => {
    const { client, bodies } = setup({
      "POST /me/recovery-code": () => json(200, { recoveryCode: "AAAA-BBBB" }),
    });
    await expect(account.reissueRecoveryCode(client, "password123")).resolves.toBe("AAAA-BBBB");
    expect(bodies).toEqual([{ password: "password123" }]);
  });

  it("空欄は送らない", async () => {
    const { client, calls } = setup({});
    await expect(account.reissueRecoveryCode(client, "")).rejects.toThrow("パスワードを入力");
    expect(calls).toEqual([]);
  });
});
