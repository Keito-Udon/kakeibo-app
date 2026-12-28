"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";
import { HttpError, isUnreachable, NOT_CONNECTED, sendJson, UNCONFIRMED_CREATE } from "@/lib/fetcher";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { revalidateGroup } from "@/lib/swr-cache";
import { MEMO_MAX_CHARS } from "@/lib/validation/expense";
import { newRequestId } from "@/lib/request-id";

export type DepositFormValues = {
  amount: number | null;
  paidById: string;
  depositedOn: string;
  memo: string;
};

// 入金の追加・編集で共用するフォーム
export function DepositForm({
  groupId,
  members,
  initial,
  depositId,
}: {
  groupId: string;
  members: { id: string; displayName: string }[];
  initial: DepositFormValues;
  depositId?: string; // 指定があれば編集
}) {
  const router = useRouter();
  const isEdit = depositId !== undefined;
  const [amount, setAmount] = useState(initial.amount === null ? "" : String(initial.amount));
  const [paidById, setPaidById] = useState(initial.paidById);
  const [depositedOn, setDepositedOn] = useState(initial.depositedOn);
  const [memo, setMemo] = useState(initial.memo);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [requestId] = useState(newRequestId); // 030

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const body = { amount: Number(amount), paidById, depositedOn, memo };
    try {
      const url = `/api/groups/${groupId}/deposits`;
      if (isEdit) {
        await sendJson("PATCH", `${url}/${depositId}`, body);
      } else {
        await sendJson("POST", url, { ...body, requestId });
      }
      await revalidateGroup(groupId);
      router.push("/deposits");
    } catch (err) {
      const status = err instanceof HttpError ? err.status : null;
      setError(
        isUnreachable(err)
          ? isEdit
            ? NOT_CONNECTED
            : UNCONFIRMED_CREATE
          : status === 429
          ? RATE_LIMIT_MESSAGE
          : isEdit && status === 404
          ? "この入金は既に削除されています"
          : `保存に失敗しました（金額は1円以上1億円以下の整数、メモは${MEMO_MAX_CHARS}文字以内、日付は必須です）`,
      );
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 pb-12 pt-4">
      <Link
        data-testid="deposit-form-back"
        href="/deposits"
        className="flex items-center gap-1 self-start text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        入金の一覧に戻る
      </Link>

      <Card>
        <h1 className="mb-4 text-lg font-bold text-foreground">
          {isEdit ? "入金を編集" : "入金を記録"}
        </h1>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Field label="金額（円）">
            <Input
              data-testid="deposit-form-amount"
              type="number"
              inputMode="numeric"
              placeholder="10000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="入金した人">
            <Select
              data-testid="deposit-form-paid-by"
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="日付">
            <Input
              data-testid="deposit-form-date"
              type="date"
              value={depositedOn}
              onChange={(e) => setDepositedOn(e.target.value)}
            />
          </Field>
          <Field label="メモ（任意）">
            <Textarea
              data-testid="deposit-form-memo"
              rows={3}
              placeholder="4月の会費"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </Field>

          {error && <ErrorMessage testId="deposit-form-error">{error}</ErrorMessage>}

          <Button data-testid="deposit-form-submit" type="submit" loading={submitting}>
            保存する
          </Button>
        </form>
      </Card>
    </main>
  );
}
