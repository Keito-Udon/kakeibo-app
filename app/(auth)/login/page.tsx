"use client";

import { PiggyBank } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";

import { loginAction } from "./actions";

// アカウントを削除した直後の表示（007）
function DeletedNotice() {
  if (useSearchParams().get("deleted") !== "1") return null;
  return (
    <p data-testid="account-deleted" role="status" className="text-sm font-medium text-foreground">
      アカウントを削除しました
    </p>
  );
}

export default function LoginPage() {
  const [error, formAction, pending] = useActionState(loginAction, null);
  // 失敗してもIDは残す
  const [loginId, setLoginId] = useState("");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <PiggyBank className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold">ログイン</h1>
        <p className="text-sm text-muted">共有家計簿におかえりなさい</p>
      </div>

      <Suspense>
        <DeletedNotice />
      </Suspense>

      <Card className="w-full max-w-sm">
        <form className="flex flex-col gap-4" action={formAction}>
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
        <Link href="/signup" className="font-medium text-primary hover:underline">
          アカウント作成
        </Link>
      </p>
    </main>
  );
}
