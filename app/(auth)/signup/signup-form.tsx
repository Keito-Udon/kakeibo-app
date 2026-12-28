"use client";

import { PiggyBank } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RecoveryCodeLogin } from "@/components/recovery-code-login";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";
import { withNext } from "@/lib/safe-next";
import { fetchWithTimeout } from "@/lib/fetcher";

export function SignupForm({ next }: { next: string }) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetchWithTimeout("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, password, displayName }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setRecoveryCode(data.recoveryCode);
      } else {
        setError(typeof data?.error === "string" ? data.error : "登録に失敗しました");
      }
    } catch {
      setError("通信に失敗しました。もう一度お試しください");
    }
    setSubmitting(false);
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <PiggyBank className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold">アカウント作成</h1>
        <p className="text-sm text-muted">グループで使う共有家計簿をはじめましょう</p>
      </div>

      <Card className="w-full max-w-sm">
        {recoveryCode ? (
          <RecoveryCodeLogin
            recoveryCode={recoveryCode}
            loginId={loginId}
            password={password}
            next={next}
          />
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <Field label="ニックネーム">
              <Input
                data-testid="signup-displayname"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="はなこ"
                required
              />
            </Field>
            <Field label="ログインID" hint="半角の英数字と_と@で4〜20文字">
              <Input
                data-testid="signup-loginid"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                required
              />
            </Field>
            <Field label="パスワード" hint="8文字以上">
              <Input
                data-testid="signup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </Field>
            {error && <ErrorMessage testId="signup-error">{error}</ErrorMessage>}
            <p className="text-xs text-muted">
              アカウントを作成すると、
              <Link href="/terms" className="text-primary hover:underline">
                利用規約
              </Link>
              と
              <Link href="/privacy" className="text-primary hover:underline">
                プライバシーポリシー
              </Link>
              に同意したことになります。
            </p>
            <Button data-testid="signup-submit" type="submit" loading={submitting}>
              アカウントを作成する
            </Button>
          </form>
        )}
      </Card>

      <p className="text-sm text-muted">
        すでにアカウントをお持ちですか？{" "}
        <Link href={withNext("/login", next)} className="font-medium text-primary hover:underline">
          ログイン
        </Link>
      </p>
    </main>
  );
}
