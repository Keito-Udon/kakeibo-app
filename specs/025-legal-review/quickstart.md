# Quickstart: 確認の手順

## 自動の確認

```bash
npx vitest run
npm run lint && npx tsc --noEmit && npm run build
npx playwright test
cd mobile && npm run typecheck
```

## 手での確認

| 確認 | 期待 |
|---|---|
| `/privacy`、`/terms` | 本文の案のとおりで、更新日が新しい |
| Web版のメニュー | 「問い合わせ・通報」と「アカウントの削除」がある |
| iPhoneのメニューで「問い合わせ・通報」 | 宛先と件名の入ったメールが開くか、アドレスが表示される |
