import { NextResponse } from "next/server";

import { LoginIdTakenError, registerUser } from "@/lib/accounts";
import { logger } from "@/lib/logger";
import { clientKey, limiters, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { firstError, signupSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  const parsed = signupSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  if (!limiters.signup.take(clientKey(request))) {
    logger.info("user.signup.rate_limited", {});
    return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  try {
    const { recoveryCode } = await registerUser(parsed.data);
    return NextResponse.json({ recoveryCode }, { status: 201 });
  } catch (error) {
    if (error instanceof LoginIdTakenError) {
      return NextResponse.json({ error: "このログインIDは使われています" }, { status: 409 });
    }
    throw error;
  }
}
