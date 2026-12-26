# Quickstart: 動作確認

前提: Docker Desktop を起動しておく。

## 準備
1. `docker compose up -d`
2. `.env` の `DATABASE_URL` を `.env.example` の値に合わせる
3. `npx prisma migrate deploy`
4. `npx prisma generate`

## 確認

| 確認 | 操作 | 期待する結果 | 対応 |
|---|---|---|---|
| 起動 | `npm run dev` で `/signup` を開く | 表示される | SC-001 |
| 一連の操作 | 登録、グループ作成、予算、支出 | 今までと同じ表示 | FR-001 |
| 管理者 | `npx prisma studio` で所属を見る | 作成者は ADMIN、招待で参加した人は MEMBER | SC-003 |
| 自動テスト | `npm run test`、`npm run test:e2e`、`npm run lint` | すべて通る | SC-004 |
| 旧データ | `prisma/dev.db` を確認 | 残っている | FR-002 |

## やめるとき
`docker compose down`（データは残る）。データも消す場合は `docker compose down -v`。

## 記録（2026-12-26）

| 確認 | 切り替え前（SQLite） | 切り替え後（PostgreSQL） |
|---|---|---|
| Lint | 成功 | 成功 |
| ユニットテスト | 110件成功 | 110件成功 |
| E2Eテスト | 12件成功（2.3分） | 12件成功（2.7分） |

接続先は `localhost` ではなく `127.0.0.1` にする（`localhost` ではユニットテストが約6倍遅かった）。
E2Eテストの前に、初回は `npx playwright install chromium` が必要。

仕上げの確認（2026-12-26）: 空のDBへのマイグレーション3件の適用、Lint、ユニットテスト117件、E2Eテスト12件、ビルドがすべて成功。
`docker compose down -v` は開発用のアカウントが消えるため実行せず、別の空のDBで確認した。
