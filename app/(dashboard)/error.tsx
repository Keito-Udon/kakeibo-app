"use client";

import { Button } from "@/components/ui/button";

// 画面の表示や操作が失敗した場合（通信が切れた場合を含む）。030 FR-001, FR-005
export default function DashboardError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <h1 className="text-lg font-bold text-foreground">処理できませんでした</h1>
      <p className="text-sm text-muted">
        通信の状態を確認してください。操作の結果は、画面を読み直して確かめてください。
      </p>
      <Button type="button" onClick={() => retry()}>
        再試行
      </Button>
    </main>
  );
}
