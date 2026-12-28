"use client";

import { useActionState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/message";

import { memberAction } from "./actions";

// 1つの操作を1つのフォームにする。question があれば、確認してから送る
function ActionForm({
  action,
  fields,
  pending,
  question,
  testId,
  label,
}: {
  action: (formData: FormData) => void;
  fields: Record<string, string>;
  pending: boolean;
  question?: string;
  testId: string;
  label: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (question && !confirm(question)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button data-testid={testId} type="submit" variant="secondary" disabled={pending}>
        {label}
      </Button>
    </form>
  );
}

type Member = { userId: string; displayName: string; role: "ADMIN" | "MEMBER" };

export function MemberList({
  groupId,
  currentUserId,
  members,
  useBudget,
}: {
  groupId: string;
  useBudget: boolean;
  currentUserId: string;
  members: Member[];
}) {
  const [state, formAction, pending] = useActionState(memberAction, null);
  const isLast = members.length === 1;
  const isAdmin = members.some((m) => m.userId === currentUserId && m.role === "ADMIN");

  return (
    <div className="flex flex-col gap-3">
      {state?.error && <ErrorMessage testId="member-error">{state.error}</ErrorMessage>}

      {state?.message && (
        <p data-testid="member-message" role="status" className="text-sm text-foreground">
          {state.message}
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {members.map((member) => (
          <li
            key={member.userId}
            data-testid="member-item"
            className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3"
          >
            <p className="flex items-center gap-2 text-sm font-medium text-foreground">
              <span className="break-all">{member.displayName}</span>
              {member.userId === currentUserId && <span className="text-muted">（自分）</span>}
              {member.role === "ADMIN" && (
                <span data-testid="member-admin-badge">
                  <Badge tone="cash">管理者</Badge>
                </span>
              )}
            </p>
            {isAdmin && (
              <div className="flex flex-wrap gap-2">
                {/* 027: 自分の役割は変えられない */}
                {member.userId === currentUserId ? null : member.role === "MEMBER" ? (
                  <ActionForm
                    action={formAction}
                    pending={pending}
                    fields={{ intent: "promote", groupId, targetId: member.userId }}
                    testId="member-promote"
                    label="管理者にする"
                  />
                ) : (
                  <ActionForm
                    action={formAction}
                    pending={pending}
                    fields={{ intent: "demote", groupId, targetId: member.userId }}
                    testId="member-demote"
                    label="一般に戻す"
                  />
                )}
                {member.userId !== currentUserId && (
                  <ActionForm
                    action={formAction}
                    pending={pending}
                    fields={{ intent: "remove", groupId, targetId: member.userId }}
                    question={`${member.displayName}さんを除外しますか？招待リンクも無効になります。`}
                    testId="member-remove"
                    label="除外"
                  />
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {isAdmin && isLast && (
        <p data-testid="member-alone-hint" className="text-sm text-muted">
          他のメンバーが参加すると、管理者に指定できます
        </p>
      )}

      {/* 010: グループの設定。切り替えは管理者だけ */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3">
        <p data-testid="budget-use-state" className="text-sm font-medium text-foreground">
          月の予算: {useBudget ? "使う" : "使わない"}
        </p>
        {isAdmin && (
          <ActionForm
            action={formAction}
            pending={pending}
            fields={{ intent: "budget", groupId, useBudget: useBudget ? "0" : "1" }}
            question={
              useBudget
                ? "予算を使わないようにしますか？記録は消えません。後の月に使い直すと、繰越は0円から始まります。"
                : "予算を使うようにしますか？"
            }
            testId="budget-use-toggle"
            label={useBudget ? "使わないようにする" : "使うようにする"}
          />
        )}
      </div>

      <ActionForm
        action={formAction}
        pending={pending}
        fields={{ intent: "leave", groupId, ...(isLast ? { confirmDelete: "1" } : {}) }}
        testId="member-leave"
        label="このグループから退出"
        question={
          isLast
            ? "あなたが最後のメンバーです。グループは支出などの記録ごと削除されます。よろしいですか？"
            : "このグループから退出しますか？退出すると、このグループは見られなくなります。"
        }
      />
    </div>
  );
}
