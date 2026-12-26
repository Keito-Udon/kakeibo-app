# /api/v1

## 共通

- 送受信はJSON。認証が必要な操作は `Authorization: Bearer <アクセス用の鍵>`
- 失敗の返事: `{ "error": { "code": "...", "message": "日本語の文" } }`
- アプリは401を受けたら更新を1回試し、それも401ならログインの画面に戻る

| 状態 | code |
|---|---|
| 400 | `invalid_input` |
| 401 | `unauthorized`、`invalid_credentials` |
| 403 | `not_member`(所属していない・除外された)、`forbidden`(権限がない)、`wrong_password` |
| 404 | `not_found` |
| 409 | `login_id_taken`、`group_full`、`budget_not_used`、`member_rule`(管理者が必要など) |
| 429 | `rate_limited` |

鍵の組: `{ accessToken, accessExpiresAt, refreshToken, refreshExpiresAt }`

## 認証(鍵なしで呼べる)

| 操作 | 送る内容 | 返事 |
|---|---|---|
| `POST /auth/signup` | loginId, password, displayName | 201 鍵の組、recoveryCode |
| `POST /auth/login` | loginId, password | 鍵の組 |
| `POST /auth/refresh` | refreshToken | 鍵の組 |
| `POST /auth/logout` | refreshToken | 204(無効な鍵でも204) |
| `POST /auth/password-reset` | loginId, recoveryCode, password | recoveryCode |

## 自分

| 操作 | 内容 |
|---|---|
| `GET /me` | id、loginId、displayName、selectedGroupId |
| `DELETE /me` | password を送る。204 |
| `GET /me/deletion-preview` | 削除すると消えるグループ |
| `POST /me/recovery-code` | password を送る。新しい recoveryCode |
| `PUT /me/selected-group` | groupId |

## グループと管理

| 操作 | 内容 |
|---|---|
| `GET /groups`、`POST /groups` | 一覧(id、name、role、useBudget)、作成(name、useBudget) |
| `GET /groups/{id}`、`PATCH /groups/{id}` | 内容、予算を使うかの変更(管理者) |
| `GET /groups/{id}/members` | userId、displayName、role |
| `PATCH /groups/{id}/members/{userId}` | role(管理者) |
| `DELETE /groups/{id}/members/{userId}` | 除外。自分の指定は退出(最後の1人は `?confirmDelete=true` が必要) |
| `GET/POST/DELETE /groups/{id}/invite` | 確認、発行(`reissue`)、無効化 |
| `GET /invites/{token}` | グループ名、参加済みか、満員か(鍵はなくてもよい) |
| `POST /invites/{token}/accept` | 参加。groupId |

## 記録

| 操作 | 内容 |
|---|---|
| `GET /groups/{id}/months/{yearMonth}` | 予算、繰越、残額、残高、日別合計、支払額、予算の決定が必要か |
| `PUT /groups/{id}/months/{yearMonth}/budget` | amount |
| `GET /groups/{id}/days/{date}` | その日の支出(canModify つき) |
| `POST /groups/{id}/expenses` | 追加 |
| `GET/PATCH/DELETE /groups/{id}/expenses/{expenseId}` | 表示、編集、削除 |
| `GET/POST /groups/{id}/deposits` | 一覧と残高、追加 |
| `PATCH/DELETE /groups/{id}/deposits/{depositId}` | 編集、削除 |

項目と検証の内容は、今のWeb版のAPIと同じ。
