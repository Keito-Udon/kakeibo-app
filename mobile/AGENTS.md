# mobile/ (Expo SDK 58)

- Expo は版ごとに変わる。コードを書く前に https://docs.expo.dev/versions/v58.0.0/ と
  `node_modules` の型定義を確認する
- 画面は `app/`(expo-router)。画面の外の処理は `src/` に置き、`src/api` と `src/auth/session.ts` は
  React Native を読み込まない(ルートの Vitest でテストする)
- パッケージは `npx expo install` で入れる
