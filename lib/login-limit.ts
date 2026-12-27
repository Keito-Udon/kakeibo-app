import { createRateLimiter } from "@/lib/rate-limit";

const MINUTE = 60_000;

// 失敗の回数の制限（020 FR-001、research.md #1）。組 → 接続元 → ID の順に数える
export function createAttemptLimit(now: () => number = Date.now) {
  const pair = createRateLimiter({ limit: 10, windowMs: 15 * MINUTE, now });
  const address = createRateLimiter({ limit: 50, windowMs: 15 * MINUTE, now });
  const account = createRateLimiter({ limit: 100, windowMs: 60 * MINUTE, now });
  const pairKey = (ip: string, loginId: string) => `${ip}|${loginId}`;

  return {
    // 照合の前に呼ぶ。断る場合は、先に数えた分を戻す
    take(ip: string, loginId: string): boolean {
      const key = pairKey(ip, loginId);
      if (!pair.take(key)) return false;
      if (!address.take(ip)) {
        pair.refund(key);
        return false;
      }
      if (!account.take(loginId)) {
        pair.refund(key);
        address.refund(ip);
        return false;
      }
      return true;
    },
    // 成功は失敗に数えない。接続元全体の、それまでの回数は消さない
    succeed(ip: string, loginId: string): void {
      pair.reset(pairKey(ip, loginId));
      address.refund(ip);
      account.refund(loginId);
    },
    // 本人と確認できた場合は、IDの回数も消して、すぐ試せるようにする
    forget(ip: string, loginId: string): void {
      pair.reset(pairKey(ip, loginId));
      account.reset(loginId);
    },
  };
}

// 開発サーバーの再読み込みで記録が消えないように、globalThis に持つ
const globalForAttempts = globalThis as unknown as {
  attempts?: Record<"login" | "recovery", ReturnType<typeof createAttemptLimit>>;
};

const attempts = (globalForAttempts.attempts ??= {
  login: createAttemptLimit(),
  recovery: createAttemptLimit(),
});

export const loginAttempts = attempts.login;
export const recoveryAttempts = attempts.recovery;
