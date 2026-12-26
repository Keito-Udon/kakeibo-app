import { notFound } from "next/navigation";

import { MemberSpendingList } from "@/components/member-spending-list";
import { requireBudgetedGroup } from "@/lib/active-group";
import { isValidYearMonth } from "@/lib/date";

// その月の全員の支払額（012 US2）。選択中のグループが対象
export default async function MonthMembersPage({
  params,
}: {
  params: Promise<{ yearMonth: string }>;
}) {
  const { yearMonth } = await params;
  if (!isValidYearMonth(yearMonth)) {
    notFound();
  }
  const { group } = await requireBudgetedGroup();
  return <MemberSpendingList groupId={group.id} yearMonth={yearMonth} />;
}
