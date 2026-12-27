import { InviteForbiddenError, InviteNotFoundError, GroupFullError } from "@/lib/invites";
import { NotGroupMemberError } from "@/lib/groups";
import { MemberError } from "@/lib/members";
import { LoginIdTakenError } from "@/lib/accounts";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

// 断る理由。status は HTTP の状態、code はアプリが区別するための符号（014 FR-012）
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const invalidInput = (message: string) => new ApiError(400, "invalid_input", message);
export const unauthorized = () => new ApiError(401, "unauthorized", "ログインしてください");
export const notMember = () => new ApiError(403, "not_member", "このグループのメンバーではありません");
export const forbidden = (message: string) => new ApiError(403, "forbidden", message);
export const notFound = (message: string) => new ApiError(404, "not_found", message);
export const rateLimited = () => new ApiError(429, "rate_limited", RATE_LIMIT_MESSAGE);
export const tooLarge = () => new ApiError(413, "too_large", "送信する内容が大きすぎます");
export const wrongPassword = () => new ApiError(403, "wrong_password", "パスワードが違います");

// lib の各エラーを、返事の形にする。知らないエラーは null
export function toApiError(error: unknown): ApiError | null {
  if (error instanceof ApiError) return error;
  if (error instanceof NotGroupMemberError) return notMember();
  if (error instanceof InviteForbiddenError) return forbidden("この操作はできません");
  if (error instanceof InviteNotFoundError) return notFound("この招待リンクは使えません");
  if (error instanceof GroupFullError) {
    return new ApiError(409, "group_full", "このグループは満員です");
  }
  if (error instanceof MemberError) return new ApiError(409, "member_rule", error.message);
  if (error instanceof LoginIdTakenError) {
    return new ApiError(409, "login_id_taken", "このログインIDは使われています");
  }
  return null;
}
