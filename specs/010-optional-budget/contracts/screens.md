# 画面と操作

| 画面・操作 | 変更 |
|---|---|
| グループ作成、`POST /api/groups` | 「月の予算を使う」（`useBudget`、省略時 true） |
| `GET .../months/{yearMonth}` | `useBudget` を追加。false の場合は `balance` が必ず数値 |
| `GET .../deposits` | false の場合は `balance` が必ず数値 |
| `PUT .../months/{yearMonth}/budget` | 使わないグループは 409 |
| カレンダー | 使わない場合は残高を大きく表示。年月は予算画面へのリンクにしない |
| `/months/{yearMonth}/budget` | 使わない場合はカレンダーへ移る |
| `/members` | 今の設定を表示。管理者には切り替えのボタン |
