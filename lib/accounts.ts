import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import {
  generateRecoveryCode,
  hashRecoveryCode,
  matchesRecoveryCode,
} from "@/lib/recovery-code";
import { loginAttempts } from "@/lib/login-limit";
import { normalizeLoginId, type SignupInput } from "@/lib/validation/auth";

export class LoginIdTakenError extends Error {}

// IDが存在しない場合も同じだけ時間をかけて、存在が分からないようにする（006 FR-006）
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);

// ログインの確認。Web版とアプリで同じ条件と回数制限を使う（014 FR-006）。違えば null
export async function verifyCredentials(rawLoginId: string, password: string, ip: string) {
  const loginId = normalizeLoginId(rawLoginId).slice(0, 100);

  // 006 FR-020、020 FR-001。画面を通さない直接の呼び出しにも効くように、ここで数える
  if (!loginAttempts.take(ip, loginId)) {
    logger.info("user.login.rate_limited", {});
    return "rate_limited" as const;
  }

  const user = await prisma.user.findUnique({ where: { loginId } });
  const isValid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || user.deletedAt || !isValid) return null;

  loginAttempts.succeed(ip, loginId);
  return user;
}

export async function registerUser({ loginId, password, displayName }: SignupInput) {
  const recoveryCode = generateRecoveryCode();
  try {
    const user = await prisma.user.create({
      data: {
        loginId,
        displayName,
        passwordHash: await bcrypt.hash(password, 10),
        recoveryCodeHash: hashRecoveryCode(recoveryCode),
      },
    });
    logger.info("user.signup", { userId: user.id });
    return { userId: user.id, recoveryCode };
  } catch (error) {
    // 同時に登録された場合も、一意の制約で1人だけが成功する
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new LoginIdTakenError(loginId);
    }
    throw error;
  }
}

// 復旧コードが合えば、パスワードとコードを入れ替えて新しいコードを返す（006 FR-013, FR-014）。
// 合わない場合も、IDがない場合も null（どちらかは分からないようにする）
export async function resetPassword(loginId: string, recoveryCode: string, password: string) {
  const user = await prisma.user.findUnique({ where: { loginId } });
  if (!user || user.deletedAt || !matchesRecoveryCode(recoveryCode, user.recoveryCodeHash)) {
    return null;
  }

  const newCode = generateRecoveryCode();
  // 照合に使った値がまだ残っている場合だけ更新する（同時に使われても1回だけ成功する）
  const { count } = await prisma.user.updateMany({
    where: { id: user.id, recoveryCodeHash: user.recoveryCodeHash },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      recoveryCodeHash: hashRecoveryCode(newCode),
      sessionVersion: { increment: 1 },
    },
  });
  if (count === 0) return null;

  logger.info("user.password.reset", { userId: user.id });
  return newCode;
}

// ログイン中の利用者が、パスワードを確かめてコードを作り直す（006 FR-015）。違えば null
export async function reissueRecoveryCode(userId: string, password: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt || !(await bcrypt.compare(password, user.passwordHash))) {
    return null;
  }

  const newCode = generateRecoveryCode();
  await prisma.user.update({
    where: { id: userId },
    data: { recoveryCodeHash: hashRecoveryCode(newCode) },
  });
  logger.info("user.recovery_code.reissued", { userId });
  return newCode;
}
