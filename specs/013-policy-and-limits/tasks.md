# Tasks: 規約とポリシー、公開前の手直し

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

テストを先に書き、失敗を確認してから実装する（憲法II）。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: Setup

依存とスキーマの変更がないため、なし。

## Phase 2: Foundational

- [ ] T001 `lib/app-info.ts` を作る（アプリ名 `共有家計簿`、運営者 `udon`、問い合わせ先、文書の最終更新日）

## Phase 3: User Story 1 - 登録の前に文書を読める (P1) 🎯 MVP

**Independent Test**: ログインせずに開け、登録画面とメニューから開ける。

- [ ] T002 [US1] `tests/e2e/legal.spec.ts`（未ログインで開ける、運営者と問い合わせ先と更新日、登録画面とメニューのリンク）を書いて失敗を確認する
- [ ] T003 [US1] `components/legal-page.tsx`、`app/privacy/page.tsx`、`app/terms/page.tsx` を作る。本文は requirements.md の8.4と、今のコードの動きに合わせる
- [ ] T004 [US1] `app/(auth)/signup/signup-form.tsx` と `components/header-menu.tsx` にリンクを足す

## Phase 4: User Story 2 - 上限 (P2)

**Independent Test**: 上限を超える入力が、理由を表示して断られる。

- [ ] T005 [US2] `tests/unit/limits.test.ts`（グループ名10文字と11文字、絵文字、支出と予算の5000万円と超過）と `tests/e2e/legal.spec.ts` に画面の表示を足して失敗を確認する。上限を超える名前を使う既存のテストがあれば直す
- [ ] T006 [US2] `lib/validation/limits.ts` を作り、グループ作成のAPIと画面、支出と予算の検証と画面に適用する

## Phase 5: User Story 3 - タブの名前と言語 (P3)

- [ ] T007 [US3] `tests/e2e/legal.spec.ts` にタブの名前と言語の確認を足して失敗を確認し、`app/layout.tsx` を直す

## Phase 6: Polish

- [ ] T008 `README.md` と `docs/requirements/checklist.md` を直し、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

T001 → US1 → US2 → US3 → T008。
