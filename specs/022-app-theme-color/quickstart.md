# Quickstart: 確認の手順

## 自動の確認

```bash
npx vitest run
npm run lint && npx tsc --noEmit
cd mobile && npm run typecheck && npx expo-doctor
```

## iPhoneでの確認

| 確認 | 期待 |
|---|---|
| メニューで青を選ぶ | その場で色が変わる |
| 各画面 | 緑が残っていない |
| アプリを終了して開き直す | 青のまま |
| ログアウト | ログインの画面も青 |
| 6色それぞれ | 文字が読める。赤字と削除は赤のまま |
