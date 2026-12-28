// HTTPステータスを呼び出し側で判定できるようにする（例: 404 = 既に削除された支出）
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

// 返事がない通信は打ち切る（030 FR-004）
export const TIMEOUT_MS = 15_000;

export const fetchWithTimeout = (url: string, init?: RequestInit) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });

// 作成の返事がない場合。同じ画面で送り直せば、サーバーが1件にまとめる
export const UNCONFIRMED_CREATE =
  "保存できたか分かりません。このままもう一度「保存する」を押してください（二重には記録されません）。画面を閉じた場合は、一覧を確認してください";
export const NOT_CONNECTED = "サーバーにつながりません。通信の状態を確認して、もう一度お試しください";

// サーバーが入力を断ったのではなく、返事を受け取れなかったか、サーバー側の失敗
export const isUnreachable = (error: unknown) =>
  !(error instanceof HttpError) || error.status >= 500;

// ログインが無効になった場合（パスワードの再設定など）は、ログイン画面に戻す（006 FR-014）
export function leaveIfSignedOut(res: Response) {
  if (res.status === 401 && typeof window !== "undefined") {
    // 画面の状態と取得済みのデータを捨てたいので、あえてページごと読み込み直す
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
}

export async function fetcher<T>(url: string): Promise<T> {
  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    leaveIfSignedOut(res);
    // 取得の403は、グループから抜けた場合。所属している画面へ移る（008 FR-020）
    if (res.status === 403 && typeof window !== "undefined") {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    }
    throw new HttpError(res.status, `request failed: ${res.status}`);
  }
  return res.json();
}

export async function sendJson<T>(
  method: "POST" | "PUT" | "PATCH",
  url: string,
  body: unknown,
): Promise<T> {
  const res = await fetchWithTimeout(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    leaveIfSignedOut(res);
    const data = await res.json().catch(() => null);
    throw new HttpError(
      res.status,
      data?.error ? JSON.stringify(data.error) : `request failed: ${res.status}`,
    );
  }
  return res.json();
}

export function postJson<T>(url: string, body: unknown): Promise<T> {
  return sendJson<T>("POST", url, body);
}
