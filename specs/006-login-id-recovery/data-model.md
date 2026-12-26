# Data Model: 変更点

| モデル | 変更 |
|---|---|
| User | `email` を `loginId`（重複不可、小文字で保存）に名前を変える |
| User | `sessionVersion` Int、既定 0 を追加 |
| User | `recoveryCodeHash`（005で追加済み）を使う |

回数制限の記録は、DBに持たない。

## 入力の条件
- loginId: `^[A-Za-z0-9_@]{4,20}$`（`@` は 015 で追加）
- ニックネーム: 前後の空白を除いて1〜50文字
- パスワード: 8文字以上、72バイト以下（bcrypt は72バイトより後を無視するため）
