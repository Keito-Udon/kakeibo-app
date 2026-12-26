# API と画面

## API

| 操作 | 入力 | 成功 | 失敗 |
|---|---|---|---|
| `GET /api/groups/{id}/deposits` | — | 200 `{ balance, deposits }` | 401, 403 |
| `POST /api/groups/{id}/deposits` | amount, paidById, depositedOn, memo | 201 | 400, 401, 403 |
| `PATCH /api/groups/{id}/deposits/{depositId}` | 上の一部 | 200 | 400, 401, 403, 404 |
| `DELETE /api/groups/{id}/deposits/{depositId}` | — | 204 | 401, 403, 404 |

- `deposits` は日付の新しい順（同じ日は記録の新しい順）。各項目に `paidBy.displayName` と `canModify`
- `balance` は入金が0件なら `null`
- `GET .../months/{yearMonth}` に `balance` を追加
- 支出の `POST` と `PATCH` に `fundSource`（省略時は、追加は `WALLET`、編集は変更しない）

## 画面

| 画面 | 内容 |
|---|---|
| `/deposits` | 残高、入金の一覧、追加。カレンダーの残高と、メニューの「入金」から開く |
| `/deposits/new`、`/deposits/{id}/edit` | 金額、入金した人、日付、メモ |
| 支出の追加・編集 | 「お金の出どころ」を追加 |
| 日別詳細 | 立て替えの支出に「立て替え」の印 |
