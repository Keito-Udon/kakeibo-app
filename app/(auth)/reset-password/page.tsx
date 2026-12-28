"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RecoveryCodeLogin } from "@/components/recovery-code-login";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";
import { fetchWithTimeout } from "@/lib/fetcher";

export default function ResetPasswordPage() {
  const [loginId, setLoginId] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [newCode, setNewCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetchWithTimeout("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, recoveryCode: code, password }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setNewCode(data.recoveryCode);
      } else {
        setError(typeof data?.error === "string" ? data.error : "再設定に失敗しました");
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
          <KeyRound className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold">パスワードの再設定</h1>
        <p className="text-sm text-muted">登録時に控えた復旧コードを使います</p>
      </div>

      <Card className="w-full max-w-sm">
        {newCode ? (
          <RecoveryCodeLogin recoveryCode={newCode} loginId={loginId} password={password} />
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <Field label="ログインID">
              <Input
                data-testid="reset-loginid"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                required
              />
            </Field>
            <Field label="復旧コード">
              <Input
                data-testid="reset-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                placeholder="XXXX-XXXX-XXXX-XXXX"
                required
              />
            </Field>
            <Field label="新しいパスワード" hint="8文字以上">
              <Input
                data-testid="reset-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </Field>
            {error && <ErrorMessage testId="reset-error">{error}</ErrorMessage>}
            <Button data-testid="reset-submit" type="submit" loading={submitting}>
              再設定する
            </Button>
          </form>
        )}
      </Card>

      <Link href="/login" className="text-sm font-medium text-primary hover:underline">
        ログインに戻る
      </Link>
    </main>
  );
}
