"use client";

import { Button } from "@/components/ui/button";

// 取得に失敗した場合。表示中の内容は残し、古い可能性と再試行を示す（030 FR-005）
export function StaleNotice({
  error,
  hasData,
  onRetry,
}: {
  error: unknown;
  hasData: boolean;
  onRetry: () => void;
}) {
  if (!error) return null;
  return (
    <div
      data-testid="stale-notice"
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      <span>
        {hasData
          ? "最新の内容を取得できません。表示は古い可能性があります"
          : "読み込めませんでした。通信の状態を確認してください"}
      </span>
      <Button type="button" variant="secondary" onClick={onRetry}>
        再試行
      </Button>
    </div>
  );
}
