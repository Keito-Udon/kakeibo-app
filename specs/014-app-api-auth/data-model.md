# Data Model: アプリ向けのAPIと認証

## AppSession(新規)

| 項目 | 内容 |
|---|---|
| id | 識別子 |
| userId | 利用者(利用者を消すと一緒に消える) |
| sessionVersion | 発行した時の `User.sessionVersion` |
| accessTokenHash | 今のアクセス用の鍵のSHA-256(重複なし) |
| accessExpiresAt | 発行から15分 |
| createdAt | ログインした時刻 |
| revokedAt | 無効にした時刻。空なら有効 |

## RefreshToken(005で用意。列を追加)

| 項目 | 内容 |
|---|---|
| sessionId(追加) | `AppSession`(消すと一緒に消える) |
| usedAt(追加) | 更新に使った時刻。空なら未使用 |
| tokenHash | 鍵のSHA-256(重複なし) |
| expiresAt | 発行から30日 |

今のデータはないので、`sessionId` は必須にする。期限の切れた行は、更新の時に消す。

## 有効の条件

- `AppSession.revokedAt` が空
- 利用者が削除されていない
- `AppSession.sessionVersion` が利用者の値と同じ
- アクセス用は `accessExpiresAt` より前、更新用は `expiresAt` より前

## 状態の変化

| 出来事 | 変化 |
|---|---|
| 登録、ログイン | `AppSession` と `RefreshToken` を作る |
| 更新 | 鍵を両方作り直し、使った鍵に `usedAt` を付ける |
| 60秒を過ぎた再利用 | `revokedAt` を付ける |
| ログアウト | `revokedAt` を付ける |
| パスワード再設定、削除 | `sessionVersion` が増えて無効。削除では行も消す |
