import type { GroupRole } from "@prisma/client";

// 支出と入金の編集・削除は、記録した本人と管理者だけ（008 FR-030, 009 FR-005）。画面とサーバーで同じ判定を使う
export function canModifyRecord(userId: string, role: GroupRole, record: { createdById: string }) {
  return role === "ADMIN" || record.createdById === userId;
}
