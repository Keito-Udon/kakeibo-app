import { NextResponse } from "next/server";

import { reissueRecoveryCode } from "@/lib/accounts";
import { auth } from "@/lib/auth";
import { limiters, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { firstError, reissueSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "ログインしてください" }, { status: 401 });
  }

  const parsed = reissueSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  // ログイン中の端末を他人が触っても、パスワードを何度も試せないようにする
  const userId = session.user.id;
  if (!limiters.confirm.take(userId)) {
    return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  const recoveryCode = await reissueRecoveryCode(userId, parsed.data.password);
  if (!recoveryCode) {
    // 401 はログイン切れを表すので、パスワード違いは 403
    return NextResponse.json({ error: "パスワードが違います" }, { status: 403 });
  }

  limiters.confirm.reset(userId);
  return NextResponse.json({ recoveryCode });
}
