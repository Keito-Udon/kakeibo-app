import { describe, expect, it, vi } from "vitest";

import { createClient, NetworkError, type Tokens } from "../../mobile/src/api/client";
import { createSession } from "../../mobile/src/auth/session";

const pair: Tokens = {
  accessToken: "access1",
  accessExpiresAt: "2026-12-26T00:15:00.000Z",
  refreshToken: "refresh1",
  refreshExpiresAt: "2027-01-25T00:00:00.000Z",
};

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const refuse = (status: number, message: string) =>
  json(status, { error: { code: "x", message } });

type Handler = (path: string, body: Record<string, string>) => Response | Promise<Response>;

function setup({
  handler = () => json(200, pair) as Response,
  tokens = null as Tokens | null,
  installed = true,
}: { handler?: Handler; tokens?: Tokens | null; installed?: boolean } = {}) {
  let saved = tokens;
  let marked = installed;
  const calls: string[] = [];
  const client = createClient({
    baseUrl: "http://host",
    fetch: async (url, init) => {
      const path = url.replace("http://host/api/v1", "");
      calls.push(path);
      return handler(path, init.body ? JSON.parse(init.body as string) : {});
    },
    store: {
      load: async () => saved,
      save: async (next) => void (saved = next),
      clear: async () => void (saved = null),
    },
  });
  const session = createSession({
    client,
    marker: { exists: () => marked, create: () => void (marked = true) },
  });
  return { client, session, calls, tokens: () => saved, marked: () => marked };
}

describe("起動時の状態（015 US1）", () => {
  it("最初は読み込み中", () => {
    expect(setup().session.getState()).toEqual({ status: "loading" });
  });

  it("鍵があればログイン中、なければ未ログイン", async () => {
    const withTokens = setup({ tokens: pair });
    await withTokens.session.start();
    expect(withTokens.session.getState()).toEqual({ status: "signedIn" });

    const without = setup();
    await without.session.start();
    expect(without.session.getState()).toEqual({ status: "signedOut" });
  });

  it("入れ直した後は、キーチェーンに残った鍵を消す", async () => {
    const { session, tokens, marked } = setup({ tokens: pair, installed: false });
    await session.start();
    expect(session.getState()).toEqual({ status: "signedOut" });
    expect(tokens()).toBeNull();
    expect(marked()).toBe(true);
  });
});

describe("ログインとログアウト（015 US1）", () => {
  it("ログインすると鍵を保存して、変化を知らせる", async () => {
    const { session, tokens } = setup();
    await session.start();
    const listener = vi.fn();
    session.subscribe(listener);

    await session.login("taro", "password123");
    expect(tokens()).toEqual(pair);
    expect(session.getState()).toEqual({ status: "signedIn" });
    expect(listener).toHaveBeenCalled();
  });

  it("空欄は送らない", async () => {
    const { session, calls } = setup();
    await expect(session.login(" ", "password123")).rejects.toThrow("入力してください");
    await expect(session.login("taro", "")).rejects.toThrow("入力してください");
    expect(calls).toEqual([]);
  });

  it("断られた理由をそのまま返し、未ログインのまま", async () => {
    const { session } = setup({
      handler: () => refuse(401, "ログインIDまたはパスワードが違います"),
    });
    await session.start();
    await expect(session.login("taro", "wrong")).rejects.toThrow(
      "ログインIDまたはパスワードが違います",
    );
    expect(session.getState()).toEqual({ status: "signedOut" });
  });

  it("ログアウトはサーバーに伝えて、鍵を消す", async () => {
    const sent: string[] = [];
    const { session, tokens } = setup({
      tokens: pair,
      handler: (path, body) => {
        sent.push(`${path} ${body.refreshToken}`);
        return new Response(null, { status: 204 });
      },
    });
    await session.start();
    await session.logout();
    expect(sent).toEqual(["/auth/logout refresh1"]);
    expect(tokens()).toBeNull();
    expect(session.getState()).toEqual({ status: "signedOut" });
  });

  it("通信できなくても、ログアウトで鍵を消す", async () => {
    const { session, tokens } = setup({
      tokens: pair,
      handler: () => Promise.reject(new TypeError("offline")),
    });
    await session.start();
    await session.logout();
    expect(tokens()).toBeNull();
    expect(session.getState()).toEqual({ status: "signedOut" });
  });

  it("ログインが無効になったら、理由を付けて未ログインにする", async () => {
    const { client, session } = setup({
      tokens: pair,
      handler: () => refuse(401, "ログインしてください"),
    });
    await session.start();
    await expect(client.request("GET", "/me")).rejects.toThrow();
    expect(session.getState()).toEqual({
      status: "signedOut",
      reason: expect.stringContaining("もう一度ログイン"),
    });
  });

  it("通信の失敗では、ログイン中のまま（SC-003）", async () => {
    const { client, session } = setup({
      tokens: pair,
      handler: () => Promise.reject(new TypeError("offline")),
    });
    await session.start();
    await expect(client.request("GET", "/me")).rejects.toBeInstanceOf(NetworkError);
    expect(session.getState()).toEqual({ status: "signedIn" });
  });
});

describe("アカウント作成（015 US2）", () => {
  const created = () => json(201, { ...pair, recoveryCode: "AAAA-BBBB-CCCC-DDDD" });

  it("鍵を保存して、復旧コードの確認の状態になる", async () => {
    const { session, tokens } = setup({ handler: created });
    await session.start();
    await session.signup("はなこ", "hanako", "password123");
    expect(tokens()).toEqual(pair);
    expect(session.getState()).toEqual({ status: "recoveryCode", code: "AAAA-BBBB-CCCC-DDDD" });

    session.confirmRecoveryCode();
    expect(session.getState()).toEqual({ status: "signedIn" });
  });

  it("空欄は送らない", async () => {
    const { session, calls } = setup({ handler: created });
    await expect(session.signup("", "hanako", "password123")).rejects.toThrow("入力してください");
    expect(calls).toEqual([]);
  });

  it("断られた理由を返して、未ログインのまま", async () => {
    const { session, tokens } = setup({
      handler: () => refuse(409, "このログインIDは使われています"),
    });
    await session.start();
    await expect(session.signup("はなこ", "hanako", "password123")).rejects.toThrow(
      "このログインIDは使われています",
    );
    expect(tokens()).toBeNull();
    expect(session.getState()).toEqual({ status: "signedOut" });
  });
});

describe("パスワードの再設定（015 US3）", () => {
  it("新しい復旧コードを返し、ログインはしない", async () => {
    const sent: Record<string, string>[] = [];
    const { session, tokens } = setup({
      handler: (_path, body) => {
        sent.push(body);
        return json(200, { recoveryCode: "EEEE-FFFF-GGGG-HHHH" });
      },
    });
    await session.start();
    await expect(
      session.resetPassword("hanako", "AAAA-BBBB-CCCC-DDDD", "newpassword"),
    ).resolves.toBe("EEEE-FFFF-GGGG-HHHH");
    expect(sent).toEqual([
      { loginId: "hanako", recoveryCode: "AAAA-BBBB-CCCC-DDDD", password: "newpassword" },
    ]);
    expect(tokens()).toBeNull();
    expect(session.getState()).toEqual({ status: "signedOut" });
  });

  it("空欄は送らない", async () => {
    const { session, calls } = setup();
    await expect(session.resetPassword("hanako", "", "newpassword")).rejects.toThrow(
      "入力してください",
    );
    expect(calls).toEqual([]);
  });
});
