// アカウントを削除した利用者の扱い（007 data-model.md）
export const DELETED_DISPLAY_NAME = "退会したユーザー";

// 支払額の内訳で、退会した人の分をまとめた行の userId
export const DELETED_MEMBER_KEY = "deleted";

// ":" は登録できない文字なので、本物のログインIDと重ならない
export function deletedLoginId(userId: string): string {
  return `deleted:${userId}`;
}
