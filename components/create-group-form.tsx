"use client";

import { ArrowLeft, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/app-info";
import { HttpError, postJson } from "@/lib/fetcher";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { GROUP_NAME_ERROR, GROUP_NAME_MAX_CHARS } from "@/lib/validation/limits";

// グループ作成画面（FR-026）。作成したグループが選択中になり、振り分け（/）が初回の予算画面へ案内する
// backHref は所属グループがあるときの戻り先（カレンダー）。未所属なら戻る先はない
export function CreateGroupForm({ backHref }: { backHref: string | null }) {
  const hasGroup = backHref !== null;
  const router = useRouter();
  const [name, setName] = useState("");
  const [useBudget, setUseBudget] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await postJson("/api/groups", { name, useBudget });
      router.push("/");
    } catch (err) {
      // 400 は名前が上限に合わない場合（013）
      // 429 は作成の上限（020 FR-005）
      const status = err instanceof HttpError ? err.status : null;
      setError(
        status === 400
          ? GROUP_NAME_ERROR
          : status === 429
            ? RATE_LIMIT_MESSAGE
            : "グループの作成に失敗しました",
      );
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12">
      {hasGroup && (
        <Link
          data-testid="groups-new-back"
          href={backHref}
          className="flex w-full max-w-sm items-center gap-1 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          カレンダーに戻る
        </Link>
      )}

      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Users className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold">グループを作成</h1>
        <p className="max-w-xs text-sm text-muted">
          {hasGroup
            ? "新しいグループを作成します。今のグループからは抜けず、メニューの「グループ切り替え」で行き来できます。"
            : "まだどのグループにも参加していません。新しくグループを作成するか、グループの人からの招待リンクを開いてください。"}
        </p>
      </div>

      <Card className="w-full max-w-sm">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <Field label="グループ名" hint={`${GROUP_NAME_MAX_CHARS}文字以内`}>
            <Input
              data-testid="create-group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="〇〇家"
              required
            />
          </Field>
          {/* 010: 使わないグループは、財布の残高だけで管理する */}
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              data-testid="create-group-use-budget"
              type="checkbox"
              checked={useBudget}
              onChange={(e) => setUseBudget(e.target.checked)}
              className="size-4"
            />
            月の予算を使う
          </label>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <Button data-testid="create-group-submit" type="submit" loading={submitting}>
            作成する
          </Button>
        </form>
      </Card>

      {/* グループがないとメニューがないので、ここから削除の画面へ行けるようにする（007 FR-001） */}
      {!hasGroup && (
        <Link
          data-testid="groups-new-delete-account"
          href="/delete-account"
          className="text-sm text-muted hover:underline"
        >
          アカウントの削除
        </Link>
      )}
      {!hasGroup && (
        <a
          data-testid="groups-new-contact"
          href={CONTACT_MAILTO}
          className="text-center text-sm text-muted hover:underline"
        >
          問い合わせ・通報
          <span className="block text-xs">{CONTACT_EMAIL}</span>
        </a>
      )}
    </main>
  );
}
