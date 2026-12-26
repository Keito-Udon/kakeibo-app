import { DepositForm } from "@/components/deposit-form";
import { requireBudgetedGroup } from "@/lib/active-group";
import { todayJst } from "@/lib/date";
import { getGroupMembers } from "@/lib/groups";

export default async function NewDepositPage() {
  const { group, userId } = await requireBudgetedGroup();
  const members = await getGroupMembers(group.id);

  return (
    <DepositForm
      groupId={group.id}
      members={members}
      initial={{ amount: null, paidById: userId, depositedOn: todayJst(), memo: "" }}
    />
  );
}
