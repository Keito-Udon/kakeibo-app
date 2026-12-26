import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { isValidDate } from "@/lib/date";
import { getDayExpenses } from "@/lib/expenses";
import { getRole } from "@/lib/groups";
import { canModifyExpense } from "@/lib/permissions";

// 日別詳細画面の一覧。SWRのポーリング対象（FR-019, FR-021）
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ groupId: string; date: string }> },
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { groupId, date } = await params;
  const role = await getRole(session.user.id, groupId);
  if (!role) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!isValidDate(date)) {
    return NextResponse.json({ error: `invalid date: ${date}` }, { status: 400 });
  }

  const day = await getDayExpenses(groupId, date);
  return NextResponse.json({
    ...day,
    expenses: day.expenses.map((e) => ({
      ...e,
      canModify: canModifyExpense(session.user.id, role, e),
    })),
  });
}
