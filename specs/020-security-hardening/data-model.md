# Data Model: セキュリティの強化

データベースの項目の変更はない。移行もない。

## サーバーの記憶に持つ記録

| 名前 | 鍵 | 上限 | 時間 |
|---|---|---|---|
| loginPair / recoveryPair | 接続元 + ID | 10 | 15分 |
| loginIp / recoveryIp | 接続元 | 50 | 15分 |
| loginId / recoveryId | ID | 100 | 1時間 |
| groupCreate | 利用者 | 10 | 24時間 |
| recordCreate | 利用者(支出と入金で共用) | 200 | 1時間 |

今の `confirm` と `signup` は変えない。今の `login` と `recovery` は、上の3段に置き換える。

## 消す行

- `AppSession`: つながる `RefreshToken` の期限がすべて過ぎたもの(`RefreshToken` は一緒に消える)
