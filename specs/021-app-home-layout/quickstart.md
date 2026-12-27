# Quickstart: 確認の手順

## 自動の確認

```bash
docker compose up -d
npx vitest run
npm run lint && npx tsc --noEmit
cd mobile && npm run typecheck && npx expo-doctor
```

## iPhoneでの確認(`npm run dev` と、`mobile` で `npx expo start`)

| 確認 | 期待 |
|---|---|
| 右上の三本線 | 押せると分かり、カレンダーの上に右からメニューが出る |
| 外側、閉じる | 閉じる |
| 各項目 | それぞれの画面へ移り、戻るとカレンダー |
| グループの切り替え | 閉じて、切り替えた後の内容になる |
| グループの作成 | 作った後にメニューを開くと、一覧に出る |
| ログアウト、ログインし直す | メニューが正常に開く |
| 支出を追加、割合の表示 | 左に割合、右にボタンが並び、下に空白がある |
| 豆知識 | 左上に全文が出て、押しても何も起きない |
| 長いグループ名、6人以上 | ボタンや金額が隠れない |
