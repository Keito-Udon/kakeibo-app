# Quickstart: 確認の手順

自動: `npx vitest run`、`npm run lint`、`npx tsc --noEmit`、`npm run build`、`npx playwright test`、
`cd mobile && npm run typecheck`

| 手での確認(iPhone) | 操作 | 期待 |
|---|---|---|
| つながらない | `npm run dev` を止めて、画面を開く、保存する | 理由と再試行。入力は残る |
| 戻る | `npm run dev` を動かし直して、再試行する | 内容が出て、保存は1件 |

返事が届かない場合の二重の防止は、実機で作れないため、自動テストで確認する。
