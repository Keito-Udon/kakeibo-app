# Data Model: 入金の記録と財布の残高

スキーマの変更はない。

## Deposit の入力

| 項目 | 条件 |
|---|---|
| amount | 整数、1以上 100,000,000以下 |
| paidById | グループのメンバー |
| depositedOn | 実在する `YYYY-MM-DD` |
| memo | 前後の空白を除いて200文字まで、改行可。省略は `""` |

`createdById` は記録した人、`updatedById` は最後に直した人。

## ExpenseRecord.fundSource

`WALLET`（共有の財布、初期値）または `PERSONAL`（個人の立て替え）。

## 残高

`入金の合計 − fundSource が WALLET の支出の合計`。全期間。入金が0件なら表示しない。
