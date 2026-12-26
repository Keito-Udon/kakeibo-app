// HTTPステータスを呼び出し側で判定できるようにする（例: 404 = 既に削除された支出）
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

// ログインが無効になった場合（パスワードの再設定など）は、ログイン画面に戻す（006 FR-014）
export function leaveIfSignedOut(res: Response) {
  if (res.status === 401 && typeof window !== "undefined") {
    // 画面の状態と取得済みのデータを捨てたいので、あえてページごと読み込み直す
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
}

export async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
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
  const res = await fetch(url, {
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
