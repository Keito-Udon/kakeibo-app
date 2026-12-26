// サーバー（014の /api/v1）との通信と、鍵の取り直し（015 research.md #5）
export type Tokens = {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
};

export type TokenStore = {
  load(): Promise<Tokens | null>;
  save(tokens: Tokens): Promise<void>;
  clear(): Promise<void>;
};

// サーバーが断った理由。message は画面にそのまま出せる
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export class NetworkError extends Error {
  constructor() {
    super("サーバーにつながりません。通信の状態を確認してください");
  }
}

const TIMEOUT_MS = 15_000;
const SIGNED_OUT_MESSAGE = "ログインの期限が切れたか、無効になりました。もう一度ログインしてください";

type Options = {
  baseUrl: string;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  store: TokenStore;
};

export function createClient({ baseUrl, fetch, store }: Options) {
  let signedOut: (reason: string) => void = () => {};
  let generation = 0; // ログインやログアウトのたびに進む。古い取り直しの結果は捨てる
  let refreshing: Promise<void> | null = null;

  async function send(method: string, path: string, body?: unknown, accessToken?: string) {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
    try {
      return await fetch(`${baseUrl}/api/v1${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: abort.signal,
      });
    } catch {
      throw new NetworkError();
    } finally {
      clearTimeout(timer);
    }
  }

  async function read<T>(response: Response): Promise<T> {
    if (response.status === 204) return undefined as T;
    const data = await response.json().catch(() => null);
    if (response.ok && data !== null) return data as T;
    throw new ApiError(
      response.status,
      data?.error?.code ?? "unknown",
      data?.error?.message ?? "サーバーからの返事を読めませんでした",
    );
  }

  async function expire() {
    generation++;
    await store.clear();
    signedOut(SIGNED_OUT_MESSAGE);
  }

  async function refresh() {
    const started = generation;
    const tokens = await store.load();
    if (!tokens) return;
    const response = await send("POST", "/auth/refresh", { refreshToken: tokens.refreshToken });
    if (generation !== started) return;
    if (response.status === 401) return expire();
    // 通信やサーバーの一時的な失敗では、鍵を残す
    const next = await read<Tokens>(response);
    if (generation === started) await store.save(next);
  }

  // 同時に必要になっても、取り直しは1回にまとめる
  function refreshOnce() {
    refreshing ??= refresh().finally(() => (refreshing = null));
    return refreshing;
  }

  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
    { auth = true }: { auth?: boolean } = {},
  ): Promise<T> {
    if (!auth) return read<T>(await send(method, path, body));

    const used = (await store.load())?.accessToken;
    let response = await send(method, path, body, used);
    if (response.status !== 401) return read<T>(response);

    // 他の要求がもう取り直していたら、そのまま新しい鍵でやり直す
    if ((await store.load())?.accessToken === used) await refreshOnce();
    const tokens = await store.load();
    if (!tokens) return read<T>(response);

    response = await send(method, path, body, tokens.accessToken);
    if (response.status === 401) await expire();
    return read<T>(response);
  }

  return {
    request,
    onSignedOut(listener: (reason: string) => void) {
      signedOut = listener;
    },
    hasTokens: async () => (await store.load()) !== null,
    async startSession(tokens: Tokens) {
      generation++;
      await store.save(tokens);
    },
    // 端末の鍵を消して、サーバーに伝えるための更新用の鍵を返す
    async endSession(): Promise<string | null> {
      generation++;
      const tokens = await store.load();
      await store.clear();
      return tokens?.refreshToken ?? null;
    },
  };
}

export type Client = ReturnType<typeof createClient>;
