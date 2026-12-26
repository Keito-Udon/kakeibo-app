# Quickstart: 動作確認

準備: `docker compose up -d`、`npx prisma migrate deploy`、`npx prisma generate`、`npm run dev`

| 確認 | 操作 | 期待する結果 |
|---|---|---|
| 使わずに作成 | 「月の予算を使う」を外して作る | カレンダーに直接進み、残高0円が出る |
| 支出 | 支出を追加 | 残高がマイナスになる |
| 切り替え | 「メンバー」で「予算を使う」 | 予算の決定画面が出る |
| 権限 | 一般メンバーで「メンバー」を開く | 設定は見えるが、切り替えはできない |
| 自動テスト | `npm run lint`、`npm run test`、`npm run test:e2e`、`npm run build` | すべて通る |

後の月に使い直す場合の繰越は、自動テストで確認する。
