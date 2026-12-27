# Quickstart: 確認の手順

## 自動の確認

```bash
npx vitest run
npm run lint && npx tsc --noEmit
cd mobile && npm run typecheck && npx expo export --platform ios && npx expo-doctor
```

## iPhoneでの確認

| 確認 | 期待 |
|---|---|
| 右上の「…」 | ボタンの下に、アイコンと文字の一覧が開く |
| 外側を押す | 閉じる |
| 各項目 | 対応する画面が開き、戻るとカレンダーになる |
| グループ切り替え | 選んだグループのカレンダーになる |
| テーマ色 | 一覧の中で選ぶと色が変わる |
| グループがないアカウント | 入金、メンバー、招待リンク、グループ切り替えが出ない |
