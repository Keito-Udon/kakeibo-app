# Quickstart: 動作確認

準備: `docker compose up -d`、`npx prisma migrate deploy`、`npx prisma generate`、`npm run dev`

| 確認 | 操作 | 期待する結果 |
|---|---|---|
| 登録 | `/signup` で登録し、コードを控えて進む | ログインした状態になる。メールの欄がない |
| ログイン | IDを大文字で入力 | ログインできる |
| 再設定 | `/reset-password` でコードを使う | 新しいコードが出て、古いコードは使えない |
| 他の端末 | 再設定の前にログインしていた端末を操作 | ログイン画面に戻る |
| 作り直し | メニューの「復旧コード」 | パスワードを入れると新しいコードが出る |
| 回数制限 | 違うパスワードで10回失敗 | 待つように表示される |
| 自動テスト | `npm run lint`、`npm run test`、`npm run test:e2e`、`npm run build` | すべて通る |
