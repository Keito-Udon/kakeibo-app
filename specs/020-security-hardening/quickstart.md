# Quickstart: セキュリティの強化の確認

## 自動の確認

```bash
docker compose up -d db
npx vitest run
npm run lint && npx tsc --noEmit && npm run build
npx playwright test
```

## 手での確認(開発サーバーを起動して、試し用の利用者を使う。終わったら消す)

| 確認 | やり方 | 期待 |
|---|---|---|
| 組の制限 | `x-forwarded-for: 10.0.0.1` を付けて10回失敗し、もう1回 | 429 |
| 本人は入れる | 同じIDで `10.0.0.2` から正しいパスワード | 成功 |
| 接続元の制限 | 1つの接続元から、IDを変えて50回失敗 | 次はどのIDでも 429 |
| 弱いパスワード | `12345678` で登録 | 日本語で断る |
| 返事の指定 | `curl -I http://localhost:3000/login` と窓口の1つ | 指定が付く |
| 大きい送信 | 窓口に200KBを送る | 413 |
| 作成の上限 | 11個目のグループ | Web版とアプリで同じ文 |
| 画面 | Web版でログイン、記録、招待。iPhoneでログインと記録 | これまでどおり |

FR-006(古い記録)は自動の確認で見る。本番だけの指定(HSTS)は、`npm run build && npm start` で見る。
