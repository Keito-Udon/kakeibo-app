import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { requireActiveGroup } from "@/lib/active-group";
import { currentYearMonthJst } from "@/lib/date";
import { listMembers } from "@/lib/members";

import { MemberList } from "./member-list";

// メンバーの管理（008）。選択中のグループが対象
export default async function MembersPage() {
  const { userId, group } = await requireActiveGroup();
  const members = await listMembers(group.id);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 pb-12 pt-4">
      <Link
        data-testid="members-back"
        href={`/months/${currentYearMonthJst()}`}
        className="flex items-center gap-1 self-start text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        カレンダーに戻る
      </Link>
      <h1 className="break-all text-lg font-bold text-foreground">「{group.name}」のメンバー</h1>
      <MemberList
        groupId={group.id}
        currentUserId={userId}
        members={members}
        useBudget={group.useBudget}
      />
    </main>
  );
}
