import { NextResponse } from "next/server";

import { ApiError, toApiError, unauthorized } from "@/lib/api/error";
import { authenticateAccess } from "@/lib/app-session";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";

// 操作の本体は1つにして、受け付け方と返事の形だけを分ける（014 research.md #5）
export type Reply = { status?: number; data?: unknown };

type Params = Record<string, string>;
type Context<P> = { params: Promise<P> };
export type Input<P> = { request: Request; params: P };
export type UserInput<P> = Input<P> & { userId: string };

export function readJson(request: Request): Promise<Record<string, unknown>> {
  return request
    .json()
    .then((body) => (body && typeof body === "object" ? body : {}))
    .catch(() => ({}));
}

function send({ status = 200, data }: Reply) {
  return data === undefined
    ? new NextResponse(null, { status: status === 200 ? 204 : status })
    : NextResponse.json(data, { status });
}

function route<P extends Params>(
  run: (input: Input<P>) => Promise<Reply>,
  body: (error: ApiError) => unknown,
) {
  return async (request: Request, context: Context<P>) => {
    try {
      return send(await run({ request, params: await context.params }));
    } catch (error) {
      let known = toApiError(error);
      if (!known) {
        // エラーの文には入力値が混ざることがあるので、種類と場所だけを残す（014 FR-020）
        logger.error("api.error", {
          name: error instanceof Error ? error.name : "unknown",
          method: request.method,
          path: new URL(request.url).pathname.replace(/\/invites?\/[^/]+/, "/invite/***"),
        });
        known = new ApiError(500, "internal", "処理に失敗しました");
      }
      return NextResponse.json(body(known), { status: known.status });
    }
  };
}

const webBody = (error: ApiError) => ({ error: error.message });
const appBody = (error: ApiError) => ({ error: { code: error.code, message: error.message } });

// Web版: ログインはCookie
export function webRoute<P extends Params = Params>(run: (input: UserInput<P>) => Promise<Reply>) {
  return route<P>(async (input) => {
    const session = await auth();
    if (!session) throw unauthorized();
    return run({ ...input, userId: session.user.id });
  }, webBody);
}

export function webPublicRoute<P extends Params = Params>(run: (input: Input<P>) => Promise<Reply>) {
  return route<P>(run, webBody);
}

export function bearerToken(request: Request): string | null {
  return /^Bearer (\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
}

// アプリ: ログインはアクセス用の鍵
export function appRoute<P extends Params = Params>(run: (input: UserInput<P>) => Promise<Reply>) {
  return route<P>(async (input) => {
    const token = bearerToken(input.request);
    const userId = token ? await authenticateAccess(token) : null;
    if (!userId) throw unauthorized();
    return run({ ...input, userId });
  }, appBody);
}

export function appPublicRoute<P extends Params = Params>(run: (input: Input<P>) => Promise<Reply>) {
  return route<P>(run, appBody);
}
