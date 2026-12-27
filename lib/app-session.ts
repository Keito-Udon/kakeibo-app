import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";

// アプリのログイン（014 research.md #1〜#4）。鍵はランダムな値で、DBには SHA-256 の値だけを持つ
const ACCESS_MS = 15 * 60_000;
const REFRESH_MS = 30 * 24 * 60 * 60_000;
const REUSE_GRACE_MS = 60_000; // 返事が届かなかった場合の、やり直しを受け付ける時間

export type TokenPair = {
  accessToken: string;
  accessExpiresAt: Date;
  refreshToken: string;
  refreshExpiresAt: Date;
};

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");

function newPair(now: Date): TokenPair {
  return {
    accessToken: newToken(),
    accessExpiresAt: new Date(now.getTime() + ACCESS_MS),
    refreshToken: newToken(),
    refreshExpiresAt: new Date(now.getTime() + REFRESH_MS),
  };
}

const accessColumns = (pair: TokenPair) => ({
  accessTokenHash: hash(pair.accessToken),
  accessExpiresAt: pair.accessExpiresAt,
});

const refreshColumns = (userId: string, pair: TokenPair) => ({
  userId,
  tokenHash: hash(pair.refreshToken),
  expiresAt: pair.refreshExpiresAt,
});

// sessionVersion は本人確認をした時の値を渡す。同時にパスワードが再設定されたら、使えない鍵になる
export async function issueSession(userId: string, sessionVersion: number, now = new Date()) {
  const pair = newPair(now);
  // 期限が切れた記録は、ここで消す（020 FR-006）。更新用の鍵の行も一緒に消える
  await prisma.appSession.deleteMany({
    where: { refreshTokens: { every: { expiresAt: { lte: now } } } },
  });
  await prisma.appSession.create({
    data: {
      userId,
      sessionVersion,
      ...accessColumns(pair),
      refreshTokens: { create: refreshColumns(userId, pair) },
    },
  });
  logger.info("app.session.start", { userId });
  return pair;
}

type SessionWithUser = Prisma.AppSessionGetPayload<{ include: { user: true } }>;

const isLive = ({ revokedAt, sessionVersion, user }: SessionWithUser) =>
  !revokedAt && !user.deletedAt && user.sessionVersion === sessionVersion;

// アクセス用の鍵から利用者を調べる。使えなければ null
export async function authenticateAccess(token: string, now = new Date()) {
  const session = await prisma.appSession.findUnique({
    where: { accessTokenHash: hash(token) },
    include: { user: true },
  });
  if (!session || !isLive(session) || session.accessExpiresAt <= now) return null;
  return session.userId;
}

const findRefresh = (tx: Prisma.TransactionClient, token: string) =>
  tx.refreshToken.findUnique({ where: { tokenHash: hash(token) } });

// 鍵を両方作り直す。使えなければ null
export async function refreshSession(token: string, now = new Date()): Promise<TokenPair | null> {
  const found = await findRefresh(prisma, token);
  if (!found) return null;
  const { sessionId } = found;

  return prisma.$transaction(async (tx) => {
    // 同じ端末の更新は、順番に処理する
    await tx.$queryRaw`SELECT id FROM "AppSession" WHERE id = ${sessionId} FOR UPDATE`;
    const session = await tx.appSession.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });
    const current = await findRefresh(tx, token);
    if (!session || !current || !isLive(session) || current.expiresAt <= now) return null;

    if (current.usedAt && now.getTime() - current.usedAt.getTime() > REUSE_GRACE_MS) {
      // 盗まれた可能性があるので、この端末のログインを無効にする（例外にすると取り消されるので返す）
      await tx.appSession.update({ where: { id: sessionId }, data: { revokedAt: now } });
      logger.warn("app.session.reuse", { userId: session.userId });
      return null;
    }

    const pair = newPair(now);
    // やり直しの受付時間が延びないように、最初に使った時刻を残す
    await tx.refreshToken.update({
      where: { id: current.id },
      data: { usedAt: current.usedAt ?? now },
    });
    await tx.refreshToken.deleteMany({ where: { sessionId, expiresAt: { lte: now } } });
    await tx.refreshToken.create({ data: { sessionId, ...refreshColumns(session.userId, pair) } });
    await tx.appSession.update({ where: { id: sessionId }, data: accessColumns(pair) });
    logger.info("app.session.refresh", { userId: session.userId });
    return pair;
  });
}

// ログアウト。その端末だけを無効にする。知らない鍵なら何もしない
export async function revokeSession(token: string, now = new Date()) {
  const found = await findRefresh(prisma, token);
  if (!found) return;
  const { count } = await prisma.appSession.updateMany({
    where: { id: found.sessionId, revokedAt: null },
    data: { revokedAt: now },
  });
  if (count > 0) logger.info("app.session.end", { userId: found.userId });
}
