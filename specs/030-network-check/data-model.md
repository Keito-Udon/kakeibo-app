# Data Model

| 表 | 追加する列 | 制約 |
|---|---|---|
| ExpenseRecord | `requestId` 文字列、空でもよい | `(groupId, createdById, requestId)` で重複なし |
| Deposit | `requestId` 文字列、空でもよい | 同じ |

今ある記録は空のまま。空どうしは重複にならない。列を足すだけで、今のデータは変わらない。
