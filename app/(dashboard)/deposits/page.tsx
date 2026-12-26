import { DepositList } from "@/components/deposit-list";
import { requireBudgetedGroup } from "@/lib/active-group";
import { currentYearMonthJst } from "@/lib/date";

// 入金の一覧（009）
export default async function DepositsPage() {
  const { group } = await requireBudgetedGroup();
  return <DepositList groupId={group.id} backHref={`/months/${currentYearMonthJst()}`} />;
}
