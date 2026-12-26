import { InviteLink } from "@/components/invite-link";
import { requireActiveGroup } from "@/lib/active-group";
import { currentYearMonthJst } from "@/lib/date";
import { getRole } from "@/lib/groups";

// 招待リンク画面（FR-024）
export default async function InviteLinkPage() {
  const { group, userId } = await requireActiveGroup();
  const role = await getRole(userId, group.id);
  return (
    <InviteLink
      groupId={group.id}
      groupName={group.name}
      isAdmin={role === "ADMIN"}
      backHref={`/months/${currentYearMonthJst()}`}
    />
  );
}
