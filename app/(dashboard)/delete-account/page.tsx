import Link from "next/link";
import { redirect } from "next/navigation";

import { Card } from "@/components/ui/card";
import { getGroupsToBeDeleted } from "@/lib/account-deletion";
import { auth } from "@/lib/auth";

import { DeleteAccountForm } from "./delete-account-form";

// アカウント削除（007 FR-001, FR-002）。グループに入っていなくても開ける
export default async function DeleteAccountPage() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }
  const groups = await getGroupsToBeDeleted(session.user.id);

  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 py-12">
      <h1 className="text-xl font-bold">アカウントの削除</h1>

      <Card className="flex w-full max-w-sm flex-col gap-4">
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-foreground">
          <li>ログインID、パスワード、復旧コード、ニックネームが削除されます。</li>
          <li>
            グループの支出と予算の記録は残り、あなたの名前は「退会したユーザー」になります。タイトルやメモに書いた文字も残ります。
          </li>
          <li className="font-bold text-danger">削除すると、元に戻せません。</li>
        </ul>
        {groups.length > 0 && (
          <div data-testid="delete-group-names" className="rounded-lg bg-background p-3 text-sm">
            <p className="font-medium text-foreground">
              次のグループは他にメンバーがいないため、支出などの記録ごと削除されます。
            </p>
            <ul className="mt-1 list-disc pl-5">
              {groups.map((group) => (
                <li key={group.id} className="break-all">
                  {group.name}
                </li>
              ))}
            </ul>
          </div>
        )}
        <DeleteAccountForm />
      </Card>

      <Link href="/" className="text-sm font-medium text-primary hover:underline">
        削除せずに戻る
      </Link>
    </main>
  );
}
