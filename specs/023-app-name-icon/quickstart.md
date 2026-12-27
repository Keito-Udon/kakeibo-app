# Quickstart: 確認の手順

## 自動の確認

```bash
npx vitest run
npm run lint && npx tsc --noEmit && npm run build
npx playwright test
cd mobile && npm run typecheck && npx expo-doctor
```

## 手での確認

| 確認 | 期待 |
|---|---|
| Web版のタブ | 名前が「さいふの輪」で、A案の小さいアイコン |
| `/terms`、`/privacy` | 名前と更新日が新しい |
| アプリで、グループがない利用者 | 見出しが「さいふの輪」 |
| `mobile/assets/` の画像 | A案 |
| アプリのログインの状態 | 更新の前後で変わらない |

ホーム画面のアイコン、アイコンの下の名前、起動の画面は、配布用の組み立てで確認する(未確認として残す)。
