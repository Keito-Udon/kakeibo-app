import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import {
  generateRecoveryCode,
  hashRecoveryCode,
  matchesRecoveryCode,
} from "@/lib/recovery-code";
import type { SignupInput } from "@/lib/validation/auth";

export class LoginIdTakenError extends Error {}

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
