import type { GroupRole } from "@prisma/client";

// 支出の編集と削除は、記録した本人と管理者だけ（008 FR-030）。画面とサーバーで同じ判定を使う
export function canModifyExpense(userId: string, role: GroupRole, expense: { createdById: string }) {
  return role === "ADMIN" || expense.createdById === userId;
}
