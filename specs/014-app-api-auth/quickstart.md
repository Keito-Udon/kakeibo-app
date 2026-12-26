# Quickstart: 動作確認

準備: `docker compose up -d`、`npx prisma migrate deploy`、`npx prisma generate`、`npm run dev`

| 確認 | 操作 | 期待する結果 |
|---|---|---|
| ログイン | `POST /api/v1/auth/login` | 鍵の組が返る |
| 利用 | 鍵を付けて `GET /api/v1/me` | 自分の情報 |
| 更新 | `POST /api/v1/auth/refresh` | 新しい組が返り、古いアクセス用の鍵は401 |
| ログアウト | `POST /api/v1/auth/logout` の後に `GET /me` | 401 |
| Web版 | ブラウザで今までの操作 | 変わらない |
| 自動テスト | `npm run lint`、`npm run test`、`npm run test:e2e`、`npm run build` | すべて通る |

内容の詳細は [contracts/api.md](contracts/api.md) と [data-model.md](data-model.md)。
