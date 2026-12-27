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
