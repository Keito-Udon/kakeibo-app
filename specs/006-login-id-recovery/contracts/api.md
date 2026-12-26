# API

| 操作 | 入力 | 成功 | 失敗 |
|---|---|---|---|
| `POST /api/auth/signup` | loginId, password, displayName | 201 `{ recoveryCode }` | 400, 409, 429 |
| `POST /api/auth/reset-password` | loginId, recoveryCode, password | 200 `{ recoveryCode }` | 400, 401, 429 |
| `POST /api/me/recovery-code` | password（ログインが必要） | 200 `{ recoveryCode }` | 400, 401, 403, 429 |

- 失敗の本文は `{ "error": "日本語の文" }`
- 401 の再設定は、IDがない場合もコードが違う場合も同じ文にする
- ログインは Auth.js の Credentials（loginId, password）。制限中は code `rate_limited`
