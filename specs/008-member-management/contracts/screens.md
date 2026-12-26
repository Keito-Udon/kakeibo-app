# 画面と操作

## `/members`（選択中のグループ）

- 表示: メンバーのニックネームと、管理者の印。参加の順
- 全員: 「このグループから退出」。最後の1人の場合は、記録ごと消えることを確認する
- 管理者: 他の人に「管理者にする」「一般に戻す」「除外」。自分に「一般に戻す」
- 除外に成功したら「招待リンクを無効にしました」と表示
- 断る場合は理由を表示（例: 「先に他の管理者を指定してください」）
- 入口: カレンダーのメニュー「メンバー」

## 変更する操作

| 操作 | 変更 |
|---|---|
| `PATCH` / `DELETE /api/groups/{groupId}/expenses/{expenseId}` | 本人でも管理者でもなければ 403 |
| `GET /api/groups/{groupId}/days/{date}` | 各支出に `canModify` |
| `GET /api/groups/{groupId}/months/{yearMonth}` | `memberTotals` に抜けた人の行（`colorIndex: -1`） |
| `POST /api/invite/{token}` | 50人の場合は 409 |
| `/invite/{token}` | 50人の場合は「このグループは満員です（50人まで）」 |
