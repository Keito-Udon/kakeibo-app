import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { generateRecoveryCode, hashRecoveryCode } from "@/lib/recovery-code";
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
