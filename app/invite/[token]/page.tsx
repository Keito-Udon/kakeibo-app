import { Users } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { getInviteInfo, MAX_MEMBERS } from "@/lib/invites";
import { withNext } from "@/lib/safe-next";

import { inviteAction } from "./actions";

const linkButton =
  "rounded-lg px-4 py-2.5 text-center text-sm font-medium transition-colors";

// 招待の確認。ログインしていなくても開ける。開いただけでは何も変えない（011 FR-001, FR-002）
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const session = await auth();
  const info = await getInviteInfo(token, session?.user.id ?? null);
  const next = `/invite/${token}`;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-12">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Users className="size-6" aria-hidden="true" />
      </div>

      <Card className="flex w-full max-w-sm flex-col gap-4 text-center">
        {!info ? (
          <>
            <p data-testid="invite-error" className="text-sm text-foreground">
              この招待リンクは使えません。無効にされた可能性があります。グループの人に新しいリンクをもらってください。
            </p>
            <Link href="/" className="text-sm font-medium text-primary hover:underline">
              トップへ
            </Link>
          </>
        ) : info.isFull ? (
          <p data-testid="invite-error" className="text-sm text-foreground">
            このグループは満員です（{MAX_MEMBERS}人まで）。
          </p>
        ) : (
          <>
            <p data-testid="invite-group-name" className="break-all text-lg font-bold text-foreground">
              「{info.groupName}」{info.isMember ? "" : "に招待されています"}
            </p>
            {!session ? (
              <>
                <p className="text-sm text-muted">参加するには、ログインが必要です。</p>
                <Link
                  data-testid="invite-signup"
                  href={withNext("/signup", next)}
                  className={`${linkButton} bg-primary text-primary-foreground hover:bg-primary-hover`}
                >
                  アカウントを作成して参加
                </Link>
                <Link
                  data-testid="invite-login"
                  href={withNext("/login", next)}
                  className={`${linkButton} border border-border bg-surface text-foreground hover:bg-background`}
                >
                  ログインして参加
                </Link>
              </>
            ) : (
              <form action={inviteAction} className="flex flex-col gap-3">
                <input type="hidden" name="token" value={token} />
                {info.isMember ? (
                  <>
                    <p className="text-sm text-muted">すでに参加しています。</p>
                    <input type="hidden" name="intent" value="open" />
                    <Button data-testid="invite-open" type="submit">
                      カレンダーを開く
                    </Button>
                  </>
                ) : (
                  <>
                    <Button data-testid="invite-join" type="submit">
                      参加する
                    </Button>
                    <Link
                      data-testid="invite-decline"
                      href="/"
                      className="text-sm text-muted hover:underline"
                    >
                      参加しない
                    </Link>
                  </>
                )}
              </form>
            )}
          </>
        )}
      </Card>
    </main>
  );
}
