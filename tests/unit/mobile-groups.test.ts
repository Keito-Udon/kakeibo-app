import { describe, expect, it } from "vitest";

import { createClient, type Tokens } from "../../mobile/src/api/client";
import * as groups from "../../mobile/src/groups/api";

const tokens: Tokens = {
  accessToken: "access",
  accessExpiresAt: "2026-12-26T00:15:00.000Z",
  refreshToken: "refresh",
  refreshExpiresAt: "2027-01-25T00:00:00.000Z",
};

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const refuse = (status: number, code: string, message: string) =>
  json(status, { error: { code, message } });

// 送った内容を覚えて、「メソッド パス」ごとの返事を返すサーバー
function setup(replies: Record<string, () => Response>) {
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
    store: { load: async () => tokens, save: async () => {}, clear: async () => {} },
  });
  return { client, calls, bodies };
}

const family = { id: "g1", name: "家族", role: "ADMIN", useBudget: true };
const club = { id: "g2", name: "部活", role: "MEMBER", useBudget: false };
const homeReplies = (selectedGroupId: string | null, list: unknown[]) => ({
  "GET /me": () => json(200, { displayName: "はなこ", selectedGroupId }),
  "GET /groups": () => json(200, { groups: list }),
});

describe("ホームの内容（016 US1）", () => {
  it.each([
    ["選択中のグループ", "g2", [family, club], club],
    ["選んでいなければ先頭", null, [family, club], family],
    ["所属していないグループが選ばれていれば先頭", "gone", [family], family],
    ["グループがなければ null", null, [], null],
  ])("%s", async (_name, selected, list, current) => {
    const { client } = setup(homeReplies(selected, list));
    await expect(groups.loadHome(client)).resolves.toEqual({
      displayName: "はなこ",
      groups: list,
      current,
    });
  });
});

describe("グループの作成（016 US1）", () => {
  it("名前と、予算を使うかを送る", async () => {
    const { client, calls, bodies } = setup({ "POST /groups": () => json(201, { groupId: "g1" }) });
    await groups.createGroup(client, "家族", false);
    expect(calls).toEqual(["POST /groups"]);
    expect(bodies).toEqual([{ name: "家族", useBudget: false }]);
  });

  it("空欄は送らない", async () => {
    const { client, calls } = setup({});
    await expect(groups.createGroup(client, "  ", true)).rejects.toThrow("入力してください");
    expect(calls).toEqual([]);
  });

  it("断られた理由をそのまま返す", async () => {
    const { client } = setup({
      "POST /groups": () => refuse(400, "invalid_input", "グループ名は1〜10文字にしてください"),
    });
    await expect(groups.createGroup(client, "あ".repeat(11), true)).rejects.toThrow(
      "グループ名は1〜10文字にしてください",
    );
  });
});

describe("招待リンク（016 US2）", () => {
  const invite = { token: "t1", inviteUrl: "http://host/invite/t1" };

  it("今のリンクを読む。なければ null", async () => {
    const { client } = setup({ "GET /groups/g1/invite": () => json(200, { invite: null }) });
    await expect(groups.getInvite(client, "g1")).resolves.toBeNull();
  });

  it("発行と発行し直し", async () => {
    const { client, bodies } = setup({ "POST /groups/g1/invite": () => json(201, invite) });
    await expect(groups.issueInvite(client, "g1")).resolves.toEqual(invite);
    await groups.issueInvite(client, "g1", true);
    expect(bodies).toEqual([{ reissue: false }, { reissue: true }]);
  });

  it("無効化", async () => {
    const { client, calls } = setup({
      "DELETE /groups/g1/invite": () => new Response(null, { status: 204 }),
    });
    await groups.revokeInvite(client, "g1");
    expect(calls).toEqual(["DELETE /groups/g1/invite"]);
  });
});

describe("招待リンクで参加（016 US3）", () => {
  const preview = { groupName: "家族", isMember: false, isFull: false };
  const gone = () => refuse(404, "not_found", "この招待リンクは使えません");

  it("参加の前に、グループ名などを確認する", async () => {
    const { client, calls } = setup({ "GET /invites/t1": () => json(200, preview) });
    await expect(groups.previewInvite(client, "t1")).resolves.toEqual(preview);
    expect(calls).toEqual(["GET /invites/t1"]);
  });

  it("参加する", async () => {
    const { client, calls } = setup({
      "POST /invites/t1/accept": () => json(200, { groupId: "g1" }),
    });
    await groups.joinGroup(client, "t1");
    expect(calls).toEqual(["POST /invites/t1/accept"]);
  });

  it.each([
    ["確認", groups.previewInvite, "GET /invites/t1"],
    ["参加", groups.joinGroup, "POST /invites/t1/accept"],
  ])("使えないリンクは、%sで次の行動も伝える", async (_name, run, call) => {
    const { client } = setup({ [call]: gone });
    await expect(run(client, "t1")).rejects.toThrow(groups.UNUSABLE_INVITE);
  });

  it("満員などの理由は、そのまま返す", async () => {
    const { client } = setup({
      "POST /invites/t1/accept": () => refuse(409, "group_full", "このグループは満員です"),
    });
    await expect(groups.joinGroup(client, "t1")).rejects.toThrow("このグループは満員です");
  });
});

describe("切り替え（016 US4）", () => {
  it("選んだグループを送る", async () => {
    const { client, bodies } = setup({ "PUT /me/selected-group": () => json(200, {}) });
    await groups.selectGroup(client, "g2");
    expect(bodies).toEqual([{ groupId: "g2" }]);
  });

  it("除外されたグループは、理由を返す", async () => {
    const { client } = setup({
      "PUT /me/selected-group": () =>
        refuse(403, "not_member", "このグループのメンバーではありません"),
    });
    await expect(groups.selectGroup(client, "g2")).rejects.toThrow(
      "このグループのメンバーではありません",
    );
  });
});
