import { registerUser, resetPassword, verifyCredentials } from "@/lib/accounts";
import { ApiError, invalidInput, rateLimited, unauthorized } from "@/lib/api/error";
import { readJson, type Input, type Reply } from "@/lib/api/route";
import { issueSession, refreshSession, revokeSession } from "@/lib/app-session";
import { prisma } from "@/lib/db";
import { loginAttempts, recoveryAttempts } from "@/lib/login-limit";
import { logger } from "@/lib/logger";
import { clientKey, limiters } from "@/lib/rate-limit";
import { firstError, resetPasswordSchema, signupSchema } from "@/lib/validation/auth";

async function register(request: Request) {
  const parsed = signupSchema.safeParse(await readJson(request));
  if (!parsed.success) throw invalidInput(firstError(parsed.error));
  if (!limiters.signup.take(clientKey(request))) {
    logger.info("user.signup.rate_limited", {});
    throw rateLimited();
  }
  return registerUser(parsed.data);
}

// Web版の登録。ログインは画面側で行う
export async function webSignup({ request }: Input<object>): Promise<Reply> {
  const { recoveryCode } = await register(request);
  return { status: 201, data: { recoveryCode } };
}

export async function appSignup({ request }: Input<object>): Promise<Reply> {
  const { userId, recoveryCode } = await register(request);
  return { status: 201, data: { ...(await issueSession(userId, 0)), recoveryCode } };
}

export async function login({ request }: Input<object>): Promise<Reply> {
  const { loginId, password } = await readJson(request);
  if (typeof loginId !== "string" || typeof password !== "string" || !loginId || !password) {
    throw invalidInput("ログインIDとパスワードを入力してください");
  }
  const user = await verifyCredentials(loginId, password, clientKey(request));
  if (user === "rate_limited") throw rateLimited();
  if (!user) {
    throw new ApiError(401, "invalid_credentials", "ログインIDまたはパスワードが違います");
  }
  return { data: await issueSession(user.id, user.sessionVersion) };
}

async function readRefreshToken(request: Request) {
  const { refreshToken } = await readJson(request);
  return typeof refreshToken === "string" ? refreshToken : "";
}

export async function refresh({ request }: Input<object>): Promise<Reply> {
  const pair = await refreshSession(await readRefreshToken(request));
  if (!pair) throw unauthorized();
  return { data: pair };
}

export async function logout({ request }: Input<object>): Promise<Reply> {
  await revokeSession(await readRefreshToken(request));
  return { status: 204 };
}

export async function passwordReset({ request }: Input<object>): Promise<Reply> {
  const parsed = resetPasswordSchema.safeParse(await readJson(request));
  if (!parsed.success) throw invalidInput(firstError(parsed.error));
  const { loginId, recoveryCode, password } = parsed.data;

  const ip = clientKey(request);
  if (!recoveryAttempts.take(ip, loginId)) {
    logger.info("user.password.reset.rate_limited", {});
    throw rateLimited();
  }
  const newCode = await resetPassword(loginId, recoveryCode, password);
  if (!newCode) {
    throw new ApiError(401, "invalid_credentials", "ログインIDまたは復旧コードが違います");
  }
  // 本人と確認できたので、失敗の回数を消してすぐログインできるようにする
  recoveryAttempts.succeed(ip, loginId);
  loginAttempts.forget(ip, loginId);
  return { data: { recoveryCode: newCode } };
}

export async function me({ userId }: { userId: string }): Promise<Reply> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, loginId: true, displayName: true, selectedGroupId: true },
  });
  return { data: user };
}
