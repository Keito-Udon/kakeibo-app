import { reissueRecoveryCode } from "@/lib/accounts";
import { invalidInput, rateLimited, wrongPassword } from "@/lib/api/error";
import { readJson, type Reply, type UserInput } from "@/lib/api/route";
import { deleteAccount, getGroupsToBeDeleted } from "@/lib/account-deletion";
import { limiters } from "@/lib/rate-limit";
import { firstError, reissueSchema as passwordConfirmSchema } from "@/lib/validation/auth";

// ログイン中の端末を他人が触っても、パスワードを何度も試せないようにする
async function withPassword<T>(
  userId: string,
  body: unknown,
  run: (password: string) => Promise<T | null | false>,
): Promise<T> {
  const parsed = passwordConfirmSchema.safeParse(body);
  if (!parsed.success) throw invalidInput(firstError(parsed.error));
  if (!limiters.confirm.take(userId)) throw rateLimited();
  const result = await run(parsed.data.password);
  if (!result) throw wrongPassword();
  limiters.confirm.reset(userId);
  return result;
}

export async function createRecoveryCode({ request, userId }: UserInput<object>): Promise<Reply> {
  const recoveryCode = await withPassword(userId, await readJson(request), (password) =>
    reissueRecoveryCode(userId, password),
  );
  return { data: { recoveryCode } };
}

// Web版の画面の操作と共通（007）
export function deleteWithPassword(userId: string, body: unknown) {
  return withPassword(userId, body, (password) => deleteAccount(userId, password));
}

export async function deleteMe({ request, userId }: UserInput<object>): Promise<Reply> {
  await deleteWithPassword(userId, await readJson(request));
  return { status: 204 };
}

export async function getDeletionPreview({ userId }: UserInput<object>): Promise<Reply> {
  return { data: { groups: await getGroupsToBeDeleted(userId) } };
}
