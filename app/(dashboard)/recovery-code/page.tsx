"use client";

import Link from "next/link";
import { useState } from "react";

import { RecoveryCodePanel } from "@/components/recovery-code-panel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";
import { fetchWithTimeout, leaveIfSignedOut } from "@/lib/fetcher";

// 復旧コードの作り直し（006 FR-015）
export default function RecoveryCodePage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [newCode, setNewCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetchWithTimeout("/api/me/recovery-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      leaveIfSignedOut(res);
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setNewCode(data.recoveryCode);
      } else {
        setError(typeof data?.error === "string" ? data.error : "作り直しに失敗しました");
      }
    } catch {
      setError("通信に失敗しました。もう一度お試しください");
    }
    setSubmitting(false);
  }

  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 py-12">
      <h1 className="text-xl font-bold">復旧コード</h1>

      <Card className="w-full max-w-sm">
        {newCode ? (
          <RecoveryCodePanel recoveryCode={newCode}>
            <p className="text-sm text-muted">以前のコードは使えなくなりました。</p>
          </RecoveryCodePanel>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <p className="text-sm text-muted">
              新しいコードを作ります。作ると、以前のコードは使えなくなります。
            </p>
            <Field label="パスワード">
              <Input
                data-testid="reissue-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>
            {error && <ErrorMessage testId="reissue-error">{error}</ErrorMessage>}
            <Button data-testid="reissue-submit" type="submit" loading={submitting}>
              新しいコードを作る
            </Button>
          </form>
        )}
      </Card>

      <Link href="/" className="text-sm font-medium text-primary hover:underline">
        カレンダーに戻る
      </Link>
    </main>
  );
}
