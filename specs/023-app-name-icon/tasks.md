# Tasks: アプリの名前とアイコン

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[quickstart.md](quickstart.md)

テストを先に直して失敗を確認してから、差し替える(憲法II)。内部の名前(`slug`、`scheme`、端末の鍵、
データベース)は変えない。コードを書く前に、Next.js の同梱の資料と SDK 58 の資料を確認する。

## Phase 1: User Story 1 - どこでも同じ名前 (P1) 🎯 MVP

**Independent Test**: 各画面に仮の名前が残っていない。

- [X] T001 [US1] `tests/unit/app-branding.test.ts`(`APP_NAME` と `mobile/app.json` の `name` が「さいふの輪」で一致、`slug` と `scheme` は `kakeibo` のまま)を書き、`tests/e2e/legal.spec.ts` のタブの名前を直して、失敗を確認する
- [X] T002 [US1] `lib/app-info.ts`(名前と規約の更新日)、`app/(auth)/login/login-form.tsx`、`mobile/app.json` の `name`、`mobile/app/index.tsx` の見出しを直す

## Phase 2: User Story 2 - 自分たちのアイコン (P2)

**Independent Test**: アイコンがA案で、透明がなく1024×1024。

- [X] T003 [US2] `tests/unit/app-branding.test.ts` に画像の確認(`mobile/assets/icon.png` は1024×1024で透明なし、`splash-icon.png`、`app/icon.png`、`app/apple-icon.png` があり、`app/favicon.ico` がない)を足して失敗を確認する
- [X] T004 [US2] `specs/023-app-name-icon/assets/icon-source.mjs` を大きさと背景を選べる形にして、`mobile/assets/` と `app/` の画像を作り、`app/favicon.ico` と、使っていない `public/*.svg` を削除する
- [X] T005 [US2] `npx expo install expo-splash-screen` を実行し、`mobile/app.json` に起動の画面(緑の背景の中央にA案)を指定する

## Phase 3: 仕上げ

- [X] T006 `README.md`、`mobile/README.md`、`docs/requirements/checklist.md` を直し、lint、型チェック、全テスト、ビルド、expo-doctor、アプリの組み立てを実行する
- [ ] T007 quickstart.md の手順を、利用者に確認してもらう

## Dependencies

US1 → US2 → T006 → T007。
