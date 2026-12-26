import { NextResponse } from "next/server";

import { resetPassword } from "@/lib/accounts";
import { logger } from "@/lib/logger";
import { limiters, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { firstError, resetPasswordSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  const parsed = resetPasswordSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }
  const { loginId, recoveryCode, password } = parsed.data;

  if (!limiters.recovery.take(loginId)) {
    logger.info("user.password.reset.rate_limited", {});
    return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  const newCode = await resetPassword(loginId, recoveryCode, password);
  if (!newCode) {
    return NextResponse.json({ error: "ログインIDまたは復旧コードが違います" }, { status: 401 });
  }

  // 本人と確認できたので、失敗の回数を消してすぐログインできるようにする
  limiters.recovery.reset(loginId);
  limiters.login.reset(loginId);
  return NextResponse.json({ recoveryCode: newCode });
}
