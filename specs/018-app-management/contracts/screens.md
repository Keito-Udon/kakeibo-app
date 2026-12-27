# 画面

サーバーとのやり取りは [014のAPIの一覧](../../014-app-api-auth/contracts/api.md)。

| 画面 | 内容 | 使うAPI |
|---|---|---|
| メニュー | 「メンバー」(グループがある場合)、「復旧コードの作り直し」、「アカウントの削除」を足す | ― |
| メンバー | 一覧と役割、退出。管理者は役割の変更、除外、月の予算を使うかの切り替え。変える操作の前に確認を出す | `GET /groups/{id}`、`GET .../members`、`PATCH/DELETE .../members/{userId}`、`PATCH /groups/{id}` |
| 復旧コードの作り直し | パスワード。成功したら新しいコードと写すボタン | `POST /me/recovery-code` |
| アカウントの削除 | 説明、消えるグループ、パスワード、確認 | `GET /me/deletion-preview`、`DELETE /me` |
