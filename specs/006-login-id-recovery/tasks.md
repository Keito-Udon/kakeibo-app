# Tasks: ログインIDと復旧コード

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/api.md, quickstart.md

憲法の原則IIにより、テストを先に書いて失敗を確認する。

## Phase 1: Setup
- [X] T001 `node_modules/next/dist/docs/` の Route Handlers、Server Actions、redirect の説明と、`node_modules/next-auth` の `CredentialsSignin` と `jwt` コールバックの型を確認する

## Phase 2: Foundational
- [X] T002 [P] `tests/unit/recovery-code.test.ts`（形式 `XXXX-XXXX-XXXX-XXXX`、I・L・O・U を含まない、入力の読み替え）を書き、`lib/recovery-code.ts` を作る
- [X] T003 [P] `tests/unit/rate-limit.test.ts`（15分に10回まで、11回目は拒否、期間が過ぎると戻る、成功で消える）を書き、`lib/rate-limit.ts` を作る
- [X] T004 [P] `tests/unit/auth-validation.test.ts`（data-model.md の「入力の条件」と日本語の文）を書き、`lib/validation/auth.ts` を直す

## Phase 3: User Story 1 - ログインIDで登録してログインする (P1) 🎯
- [X] T005 [US1] `tests/e2e/helpers.ts` をログインIDと復旧コードの表示に合わせて直し、`tests/e2e/login-id.spec.ts`（大文字でのログイン、重複、入力の誤り、メール欄がない）を書いて失敗を確認する
- [X] T006 [US1] `prisma/schema.prisma` の `email` を `loginId` にし、`sessionVersion Int @default(0)` を追加する。マイグレーションは `RENAME COLUMN` と索引の名前の変更にし、行を消さない。`tests/unit/` の既存テストの `email` を `loginId` に直す
- [X] T007 [US1] `lib/accounts.ts` に登録を作り、`app/api/auth/signup/route.ts` を contracts のとおりにする（登録の上限 `SIGNUP_LIMIT_PER_HOUR`、ログに秘密の値を出さない）。`.env.example` と `playwright.config.ts` に上限の設定を足す
- [X] T008 [US1] `lib/auth.ts`、`app/(auth)/login/`、`types/next-auth.d.ts` を loginId にする（回数制限、IDがない場合も bcrypt の比較をする、`sessionVersion` の確認）
- [X] T009 [US1] `components/recovery-code-panel.tsx` を作り、`app/(auth)/signup/page.tsx` を直す（コードを表示し、確認後にログインする。条件はラベルの横）

## Phase 4: User Story 2 - 復旧コードで再設定する (P2)
- [X] T010 [US2] `tests/unit/accounts.test.ts`（再設定でコードが入れ替わる、古いコードは使えない、`sessionVersion` が増える）と `tests/e2e/reset-password.spec.ts`（画面の流れ、他の端末のログアウト、同じエラー表示）を書いて失敗を確認する
- [X] T011 [US2] `lib/accounts.ts`、`app/api/auth/reset-password/route.ts`、`app/(auth)/reset-password/page.tsx` を作り、ログイン画面からリンクする

## Phase 5: User Story 3 - 復旧コードを作り直す (P3)
- [X] T012 [US3] `tests/e2e/recovery-code.spec.ts`（作り直し、違うパスワード、古いコードが無効）を書いて失敗を確認する
- [X] T013 [US3] `app/api/me/recovery-code/route.ts`、`app/(dashboard)/recovery-code/page.tsx` を作り、`components/header-menu.tsx` に項目を足す

## Phase 6: Polish
- [X] T014 `README.md` の認証の説明を直し、quickstart.md の確認と全テスト、ビルドを実行する

## Dependencies
T001 → T002〜T004（並行可）→ US1 → US2 → US3 → T014。MVP は US1 まで。
