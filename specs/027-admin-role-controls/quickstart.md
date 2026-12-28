# Quickstart: 確認の手順

自動: `npx vitest run`、`npm run lint`、`npx tsc --noEmit`、`npm run build`、`npx playwright test`、
`cd mobile && npm run typecheck`

| 手での確認(アプリとWeb版) | 期待 |
|---|---|
| 1人のグループで「メンバー」 | 案内が出て、「一般に戻す」はない |
| 2人目が参加した後 | 2人目に「管理者にする」と「除外」が出る |
| 2人目を管理者にする | 2人目に「一般に戻す」が出る。自分には出ない |
| 一般のメンバーで開く | 役割を変える操作は出ない |
