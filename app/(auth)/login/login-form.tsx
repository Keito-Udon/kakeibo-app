"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";

import icon from "@/app/icon.png";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";

import { APP_NAME } from "@/lib/app-info";
import { withNext } from "@/lib/safe-next";

import { loginAction } from "./actions";

export function LoginForm({ next, deleted }: { next: string; deleted: boolean }) {
  const [error, formAction, pending] = useActionState(loginAction, null);
  // 失敗してもIDは残す
  const [loginId, setLoginId] = useState("");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        {/* マークと名前（023 FR-005） */}
        <Image src={icon} alt="" width={72} height={72} className="rounded-2xl" priority />
        <p className="text-2xl font-bold">{APP_NAME}</p>
        <h1 className="text-xl font-bold">ログイン</h1>
        <p className="text-sm text-muted">おかえりなさい</p>
      </div>

      {/* アカウントを削除した直後の表示（007） */}
      {deleted && (
        <p data-testid="account-deleted" role="status" className="text-sm font-medium text-foreground">
          アカウントを削除しました
        </p>
      )}

      <Card className="w-full max-w-sm">
        <form className="flex flex-col gap-4" action={formAction}>
          <input type="hidden" name="next" value={next} />
          <Field label="ログインID">
            <Input
              data-testid="login-loginid"
              name="loginId"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </Field>
          <Field label="パスワード">
            <Input data-testid="login-password" name="password" type="password" required />
          </Field>
          {error && <ErrorMessage testId="login-error">{error}</ErrorMessage>}
          <Button data-testid="login-submit" type="submit" loading={pending}>
            ログイン
          </Button>
        </form>
      </Card>

      <Link
        data-testid="login-reset-link"
        href="/reset-password"
        className="text-sm font-medium text-primary hover:underline"
      >
        パスワードを忘れた場合
      </Link>

      <p className="text-sm text-muted">
        アカウントをお持ちでないですか？{" "}
        <Link href={withNext("/signup", next)} className="font-medium text-primary hover:underline">
          アカウント作成
        </Link>
      </p>
    </main>
  );
}
