// 回数制限（006 FR-020〜022）。サーバーは1台なので、メモリに持つ（research.md #2）
export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
}: {
  limit: number;
  windowMs: number;
  now?: () => number;
}) {
  const entries = new Map<string, { count: number; expiresAt: number }>();

  return {
    // 試行を1回数える。上限に達していれば false。照合の前に呼ぶことで、同時の試行ですり抜けない
    take(key: string): boolean {
      const time = now();
      let entry = entries.get(key);
      if (!entry || entry.expiresAt <= time) {
        // 期限切れの記録が溜まらないように、ときどき掃除する
        if (entries.size > 10_000) {
          for (const [k, v] of entries) if (v.expiresAt <= time) entries.delete(k);
        }
        entry = { count: 0, expiresAt: time + windowMs };
        entries.set(key, entry);
      }
      if (entry.count >= limit) return false;
      entry.count += 1;
      // 上限に達した時点から、まるまる windowMs のあいだ受け付けない
      if (entry.count === limit) entry.expiresAt = time + windowMs;
      return true;
    },
    // 数えた1回を戻す（失敗ではなかった場合）
    refund(key: string): void {
      const entry = entries.get(key);
      if (entry && entry.count > 0) entry.count -= 1;
    },
    reset(key: string): void {
      entries.delete(key);
    },
  };
}

export const RATE_LIMIT_MESSAGE = "回数の上限に達しました。時間をおいて、もう一度お試しください";

// 開発サーバーの再読み込みで記録が消えないように、globalThis に持つ
const globalForLimits = globalThis as unknown as {
  limiters?: Record<"confirm" | "signup" | "groupCreate" | "recordCreate", ReturnType<typeof createRateLimiter>>;
};

export const limiters = (globalForLimits.limiters ??= {
  // ログイン中のパスワードの確認（復旧コードの作り直し、アカウント削除で共用）
  confirm: createRateLimiter({ limit: 10, windowMs: 15 * 60_000 }),
  signup: createRateLimiter({
    limit: Number(process.env.SIGNUP_LIMIT_PER_HOUR) || 10,
    windowMs: 60 * 60_000,
  }),
  // 作成の上限（020 FR-005）。支出と入金は同じ記録で数える
  groupCreate: createRateLimiter({ limit: 10, windowMs: 24 * 60 * 60_000 }),
  recordCreate: createRateLimiter({ limit: 200, windowMs: 60 * 60_000 }),
});

// 接続元。手前の中継サーバーが末尾に足した値を使う（research.md #2）
export function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}
