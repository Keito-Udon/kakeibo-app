"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";
import { HttpError, isUnreachable, NOT_CONNECTED, sendJson, UNCONFIRMED_CREATE } from "@/lib/fetcher";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { revalidateGroup } from "@/lib/swr-cache";
import { countChars } from "@/lib/text";
import { MEMO_MAX_CHARS, TITLE_MAX_CHARS } from "@/lib/validation/expense";
import { AMOUNT_RANGE_TEXT } from "@/lib/validation/limits";
import { newRequestId } from "@/lib/request-id";

type Member = { id: string; displayName: string };

export type ExpenseFormValues = {
  amount: number | null;
  title: string;
  memo: string;
  paidById: string;
  paymentMethod: "CASH" | "MOBILE";
  fundSource: "WALLET" | "PERSONAL";
  spentOn: string;
};

// 支出追加・支出編集で共用する入力フォーム（contracts/screens.md「支出追加・支出編集」）
export function ExpenseForm({
  groupId,
  members,
  initial,
  expenseId,
}: {
  groupId: string;
  members: Member[];
  initial: ExpenseFormValues;
  expenseId?: string; // 指定があれば編集
}) {
  const router = useRouter();
  const isEdit = expenseId !== undefined;
  const [amount, setAmount] = useState(initial.amount === null ? "" : String(initial.amount));
  const [title, setTitle] = useState(initial.title);
  const [memo, setMemo] = useState(initial.memo);
  const [paidById, setPaidById] = useState(initial.paidById);
  const [paymentMethod, setPaymentMethod] = useState(initial.paymentMethod);
  const [spentOn, setSpentOn] = useState(initial.spentOn);
  const [fundSource, setFundSource] = useState(initial.fundSource);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [requestId] = useState(newRequestId); // 030: この画面からの送り直しは1件になる

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const body = { amount: Number(amount), title, memo, paidById, paymentMethod, fundSource, spentOn };
    try {
      if (isEdit) {
        await sendJson("PATCH", `/api/groups/${groupId}/expenses/${expenseId}`, body);
      } else {
        await sendJson("POST", `/api/groups/${groupId}/expenses`, { ...body, requestId });
      }
      await revalidateGroup(groupId);
      router.push(`/days/${spentOn}`);
    } catch (err) {
      // Edge Cases: 編集中に他のメンバーが削除した
      if (isUnreachable(err)) {
        setError(isEdit ? NOT_CONNECTED : UNCONFIRMED_CREATE);
      } else if (isEdit && err instanceof HttpError && err.status === 404) {
        setError("この支出は既に削除されています");
      } else if (err instanceof HttpError && err.status === 429) {
        setError(RATE_LIMIT_MESSAGE);
      } else {
        setError(
          `保存に失敗しました（金額は${AMOUNT_RANGE_TEXT}、タイトルは${TITLE_MAX_CHARS}文字以内で必須、メモは${MEMO_MAX_CHARS}文字以内、支出日は必須です）`,
        );
      }
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 pb-12 pt-4">
      <button
        data-testid="expense-form-back"
        type="button"
        onClick={() => router.back()}
        className="flex items-center gap-1 self-start text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        戻る
      </button>

      <Card>
        <h1 className="mb-4 text-lg font-bold text-foreground">
          {isEdit ? "支出を編集" : "支出を追加"}
        </h1>
        {/* 入力チェックはサーバー側（FR-022）に任せ、エラーを画面に表示する */}
        <form
          data-testid="expense-form"
          className="flex flex-col gap-4"
          onSubmit={handleSubmit}
          noValidate
        >
          <Field label="金額（円）">
            <Input
              data-testid="expense-form-amount"
              type="number"
              inputMode="numeric"
              placeholder="1500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          {/* 004: 「内容」をタイトル（1行・必須）とメモ（複数行・任意）に分ける。上限は入力を止めず文字数で知らせる */}
          <Field label="タイトル">
            <Input
              data-testid="expense-form-title"
              placeholder="スーパー"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <CharCount testId="expense-form-title-count" value={title} max={TITLE_MAX_CHARS} />
          </Field>
          <Field label="メモ（任意）">
            <Textarea
              data-testid="expense-form-memo"
              placeholder={"野菜・牛乳\n○○店"}
              rows={4}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
            <CharCount testId="expense-form-memo-count" value={memo} max={MEMO_MAX_CHARS} />
          </Field>
          <Field label="支出日">
            <Input
              data-testid="expense-form-date"
              type="date"
              value={spentOn}
              onChange={(e) => setSpentOn(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="支払者">
              <Select
                data-testid="expense-form-paid-by"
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
            <Field label="支払い方法">
              <Select
                data-testid="expense-form-payment-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as "CASH" | "MOBILE")}
              >
                <option value="CASH">現金</option>
                <option value="MOBILE">モバイル決済</option>
              </Select>
            </Field>
          </div>

          {/* 009: 立て替えは、財布の残高から引かない */}
          <Field label="お金の出どころ">
            <Select
              data-testid="expense-form-fund-source"
              value={fundSource}
              onChange={(e) => setFundSource(e.target.value as "WALLET" | "PERSONAL")}
            >
              <option value="WALLET">共有の財布</option>
              <option value="PERSONAL">個人の立て替え</option>
            </Select>
          </Field>

          {error && <ErrorMessage testId="expense-form-error">{error}</ErrorMessage>}

          <Button data-testid="expense-form-submit" type="submit" loading={submitting}>
            保存する
          </Button>
        </form>
      </Card>
    </main>
  );
}

// 前後の空白を除いた見た目の文字数と上限（004 FR-004、保存時の判定と同じ数え方）。超えたら赤字
function CharCount({ testId, value, max }: { testId: string; value: string; max: number }) {
  const count = countChars(value.trim());
  const over = count > max;
  return (
    <span
      data-testid={testId}
      data-over={over ? "true" : "false"}
      className={`self-end text-xs font-normal ${over ? "font-medium text-danger" : "text-muted"}`}
    >
      {count}/{max}
    </span>
  );
}
