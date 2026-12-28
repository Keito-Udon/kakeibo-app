# Quickstart: 確認の手順

```bash
npm run db:backup     # 控えができる
npm run db:verify     # 「すべて一致」と出る
git status            # backups/ が出ない
```

利用中への復元は、`npm run dev` を止めて `npm run db:restore` を実行し、確認の入力の後、今までの内容が
表示されることと、ログインし直しが必要になることを確認する。
