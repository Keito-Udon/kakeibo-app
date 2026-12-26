# Data Model: 予算を使うかどうかの選択

## BudgetPause（新規）

| 項目 | 内容 |
|---|---|
| id | 識別子 |
| groupId | グループ。グループの削除で一緒に消える |
| fromMonth | 使うのをやめた月 `YYYY-MM` |
| toMonth | 使い直した月。使っていない間は null |

月 m は、`fromMonth <= m` かつ（`toMonth` が null または `m < toMonth`）なら「使わなかった月」。

## 切り替え

| 操作 | 処理 |
|---|---|
| 予算を使わずに作成 | `useBudget = false`、`fromMonth = 今月` の行を作る |
| やめる | `useBudget = false`、`fromMonth = 今月` の行を作る |
| 同じ月に戻す | `useBudget = true`、その行を削除 |
| 後の月に戻す | `useBudget = true`、`toMonth = 今月` |

## 予算の決定画面が必要な場合

`useBudget` が true で、直近の `toMonth` 以降（なければ全期間）の月の予算が1件もない。
