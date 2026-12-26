import { describe, expect, it, vi } from "vitest";

import { ApiError, createClient, NetworkError, type Tokens } from "../../mobile/src/api/client";
import { resolveApiUrl } from "../../mobile/src/api/url";

describe("接続先の決定（015 FR-009）", () => {
  it("指定があれば使い、末尾の / は取る", () => {
    expect(resolveApiUrl({ envUrl: "https://example.com/", isDev: false })).toBe(
      "https://example.com",
    );
    expect(resolveApiUrl({ envUrl: "http://10.0.0.2:4000", isDev: true })).toBe(
      "http://10.0.0.2:4000",
    );
  });

  it("開発中で指定がなければ、接続しているパソコンの3000番", () => {
    expect(resolveApiUrl({ isDev: true, hostUri: "192.168.1.5:8081" })).toBe(
      "http://192.168.1.5:3000",
    );
  });

  it("本番は指定が必須で、https 以外は受け付けない", () => {
    expect(() => resolveApiUrl({ isDev: false, hostUri: "192.168.1.5:8081" })).toThrow();
    expect(() => resolveApiUrl({ envUrl: "http://example.com", isDev: false })).toThrow();
  });
});

const tokens = (n: number): Tokens => ({
  accessToken: `access${n}`,
  accessExpiresAt: "2026-12-26T00:15:00.000Z",
  refreshToken: `refresh${n}`,
  refreshExpiresAt: "2027-01-25T00:00:00.000Z",
});

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const unauthorized = () => json(401, { error: { code: "unauthorized", message: "ログインしてください" } });

function memoryStore(initial: Tokens | null) {
  let value = initial;
  return {
    load: async () => value,
    save: async (next: Tokens) => void (value = next),
    clear: async () => void (value = null),
    current: () => value,
  };
}

type Handler = (path: string, init: RequestInit) => Response | Promise<Response>;

function setup(handler: Handler, initial: Tokens | null = tokens(1)) {
  const store = memoryStore(initial);
  const calls: { path: string; authorization: string | undefined; body: unknown }[] = [];
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    const path = url.replace("http://host/api/v1", "");
    calls.push({
      path,
      authorization: (init.headers as Record<string, string>).Authorization,
      body: init.body ? JSON.parse(init.body as string) : undefined,
    });
    return handler(path, init);
  });
  const client = createClient({ baseUrl: "http://host", fetch, store });
  const onSignedOut = vi.fn();
  client.onSignedOut(onSignedOut);
  const refreshCount = () => calls.filter((c) => c.path === "/auth/refresh").length;
  return { client, store, calls, onSignedOut, refreshCount };
}

// 鍵1は期限切れ、取り直すと鍵2になるサーバー
const expiringServer: Handler = (path, init) => {
  if (path === "/auth/refresh") return json(200, tokens(2));
  const { Authorization } = init.headers as Record<string, string>;
  return Authorization === "Bearer access2" ? json(200, { ok: path }) : unauthorized();
};

describe("通信と鍵の取り直し（015 FR-003）", () => {
  it("アクセス用の鍵を付けて送る", async () => {
    const { client, calls } = setup(() => json(200, { id: "u1" }));
    await expect(client.request("GET", "/me")).resolves.toEqual({ id: "u1" });
    expect(calls).toEqual([{ path: "/me", authorization: "Bearer access1", body: undefined }]);
  });

  it("鍵なしの操作は、鍵を付けず、401でも取り直さない", async () => {
    const { client, calls } = setup(() =>
      json(401, { error: { code: "invalid_credentials", message: "ログインIDまたはパスワードが違います" } }),
    );
    await expect(
      client.request("POST", "/auth/login", { loginId: "a" }, { auth: false }),
    ).rejects.toMatchObject({ code: "invalid_credentials", message: "ログインIDまたはパスワードが違います" });
    expect(calls).toEqual([{ path: "/auth/login", authorization: undefined, body: { loginId: "a" } }]);
  });

  it("401なら取り直して1回やり直す", async () => {
    const { client, store, refreshCount } = setup(expiringServer);
    await expect(client.request("GET", "/me")).resolves.toEqual({ ok: "/me" });
    expect(refreshCount()).toBe(1);
    expect(store.current()).toEqual(tokens(2));
  });

  it("同時に401になっても、取り直しは1回", async () => {
    const { client, refreshCount } = setup(expiringServer);
    await Promise.all([client.request("GET", "/me"), client.request("GET", "/groups")]);
    expect(refreshCount()).toBe(1);
  });

  it("他の要求が取り直した後に401が届いたら、取り直さずにやり直す", async () => {
    let release = () => {};
    const slow = new Promise<void>((resolve) => (release = resolve));
    const { client, refreshCount } = setup(async (path, init) => {
      const reply = expiringServer(path, init);
      if (path === "/groups" && (init.headers as Record<string, string>).Authorization === "Bearer access1") {
        await slow;
      }
      return reply;
    });
    const groups = client.request("GET", "/groups");
    await client.request("GET", "/me");
    release();
    await expect(groups).resolves.toEqual({ ok: "/groups" });
    expect(refreshCount()).toBe(1);
  });

  it("取り直しが401なら、鍵を消してログアウトを知らせる", async () => {
    const { client, store, onSignedOut } = setup(() => unauthorized());
    await expect(client.request("GET", "/me")).rejects.toBeInstanceOf(ApiError);
    expect(store.current()).toBeNull();
    expect(onSignedOut).toHaveBeenCalledOnce();
  });

  it.each([
    ["通信の失敗", () => Promise.reject(new TypeError("Network request failed")), NetworkError],
    ["サーバーの失敗", () => Promise.resolve(json(500, { error: { code: "internal", message: "処理に失敗しました" } })), ApiError],
  ])("取り直しが%sなら、鍵を残す", async (_name, refreshReply, errorClass) => {
    const { client, store, onSignedOut } = setup((path) =>
      path === "/auth/refresh" ? refreshReply() : unauthorized(),
    );
    await expect(client.request("GET", "/me")).rejects.toBeInstanceOf(errorClass);
    expect(store.current()).toEqual(tokens(1));
    expect(onSignedOut).not.toHaveBeenCalled();
  });

  it("取り直しの途中でログアウトしたら、新しい鍵を保存しない", async () => {
    let release = () => {};
    const slow = new Promise<void>((resolve) => (release = resolve));
    const { client, store, refreshCount } = setup(async (path, init) => {
      if (path === "/auth/refresh") await slow;
      return expiringServer(path, init);
    });
    const pending = client.request("GET", "/me");
    await vi.waitFor(() => expect(refreshCount()).toBe(1));
    await expect(client.endSession()).resolves.toBe("refresh1");
    release();
    await expect(pending).rejects.toBeInstanceOf(ApiError);
    expect(store.current()).toBeNull();
  });

  it("204の返事は中身なし", async () => {
    const { client } = setup(() => new Response(null, { status: 204 }));
    await expect(client.request("POST", "/auth/logout", {}, { auth: false })).resolves.toBeUndefined();
  });

  it("読めない返事でも、日本語の文にする", async () => {
    const { client } = setup(() => new Response("<html>", { status: 502 }));
    await expect(client.request("GET", "/me")).rejects.toMatchObject({
      status: 502,
      message: "サーバーからの返事を読めませんでした",
    });
  });
});
