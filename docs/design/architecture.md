# kakeibo-app 全体設計

- 作成日: 2026-12-26
- 状態: 草案。決定済みなのは「iOSアプリをExpo（React Native）で作る」ことと「DBはPostgreSQL」で、他は提案
- 要件: [要件定義書](../requirements/requirements.md)、[利用の場面](../requirements/usecases.md)

## 1. 構成

```mermaid
flowchart LR
  app["iOSアプリ（Expo）"] -- HTTPS / JSON --> proxy["Caddy（HTTPS）"]
  proxy --> api["APIサーバー（Next.js）"]
  api --> db[("PostgreSQL")]
  db -- 1日1回 --> backup[("別の場所のバックアップ")]
```

| 要素 | 提案 | 理由 |
|---|---|---|
| アプリ | Expo（TypeScript） | 決定済み |
| API | 今のNext.jsを使い、`/api/v1/` を追加 | `lib/` の計算と検証、テストを活かせる |
| DB | PostgreSQL（決定）。まずAPIと同じVPSに置く | 利用者が増えても対応しやすい。追加の費用がない |
| サーバー | 有料のVPS 1台（メモリ2GB） | 月3,000円以内（NF-33） |
| コードの置き場所 | 同じリポジトリの `mobile/` | 型と検証の共有がしやすい |

Web版の画面は、アプリが公開できるまで残す。

## 2. 認証
- ログインすると、短期のアクセストークン（15分）と長期の更新トークン（30日）を返す（[014](../../specs/014-app-api-auth/research.md)で実装）
- どちらもランダムな値で、ハッシュだけをDBに保存する。ログアウト、パスワードの再設定、アカウント削除ですぐ無効になる
- ログインはログインIDとパスワードで行う。メールアドレスは集めない
- アプリはトークンをiOSのキーチェーンに保存する（`expo-secure-store`）
- すべてのAPIで、所属と権限をサーバー側で確認する

## 3. データベースの変更

| 対象 | 変更 | 対応する要件 |
|---|---|---|
| User | `deletedAt` と `recoveryCodeHash` を追加し、`email` は `loginId` に置き換える。削除時は個人の情報を消し、行は残す | I-01 |
| GroupMember | `role`（管理者・一般）を追加。退出・除外は所属の削除 | N-01 |
| Group | `useBudget`（予算を使うか）を追加 | N-03 |
| Deposit（新規） | グループ、金額、入金した人、日付、メモ、記録者 | N-02 |
| ExpenseRecord | `fundSource`（共有の財布・個人の立て替え）を追加 | N-02 |
| RefreshToken（新規） | ユーザー、ハッシュ、期限、無効化日時 | 認証 |

- SQLiteからPostgreSQLへ移すため、Prismaのマイグレーションを作り直す。既存データは引き継がない
- 開発とテストでもPostgreSQLを使う
- バックアップは `pg_dump` を1日1回実行し、別の場所に保存する（NF-11）
- 残高 ＝ 入金の合計 − 「共有の財布」から払った支出の合計
- 予算の残額は、払い方の出どころに関係なく、すべての支出を数える

## 4. API（`/api/v1`）

実装済み。正確な一覧と返事の形は[014のAPIの一覧](../../specs/014-app-api-auth/contracts/api.md)。

| 分類 | 操作 |
|---|---|
| 認証 | `POST /auth/signup` `login` `refresh` `logout`、`POST /auth/password-reset`（IDと復旧コード）、`POST /me/recovery-code` |
| 自分 | `GET /me`、`DELETE /me` |
| グループ | `GET/POST /groups`、`GET/PATCH /groups/{id}` |
| メンバー | `GET /groups/{id}/members`、`PATCH/DELETE /groups/{id}/members/{userId}` |
| 招待 | `POST/DELETE /groups/{id}/invite`、`POST /invites/{token}/accept` |
| 月の表示 | `GET /groups/{id}/months/{yearMonth}`（予算、残額、残高、日別合計、支払額） |
| 予算 | `PUT /groups/{id}/months/{yearMonth}/budget` |
| 支出 | `GET /groups/{id}/days/{date}`、`POST /groups/{id}/expenses`、`GET/PATCH/DELETE /groups/{id}/expenses/{expenseId}` |
| 入金 | `GET/POST /groups/{id}/deposits`、`PATCH/DELETE /groups/{id}/deposits/{depositId}` |

他のメンバーの変更は、今と同じく3秒ごとの再取得で反映する（NF-04）。

## 5. まだ決めていないこと
- ドメイン名とアプリ名
- 招待リンクからアプリを開く方法（Universal Links）。アプリがない人に見せるページも必要
- 画面の一覧と見た目

## 6. 作る順番（案）
1. PostgreSQLへの移行と、データベースの変更
2. アプリ向けの認証
3. 既存機能のAPI化
4. 新機能（メンバー管理、入金、予算の選択）
5. アプリの画面
6. 本番サーバーの構築
