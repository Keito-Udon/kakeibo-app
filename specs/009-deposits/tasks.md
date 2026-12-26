# Tasks: 入金の記録と財布の残高

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/api.md](contracts/api.md)

テストを先に書き、失敗を確認してから実装する（憲法II）。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: Setup

依存とスキーマの変更がないため、なし。

## Phase 2: Foundational

- [X] T001 `lib/permissions.ts` の `canModifyExpense` を `canModifyRecord` に改名し、使っている所（支出のAPI、日ごとの一覧、編集画面、テスト）を合わせる

## Phase 3: User Story 1 - 入金を記録して残高を見る (P1) 🎯 MVP

**Independent Test**: 残高が「入金の合計 − 共有の財布の支出の合計」になる。

- [X] T002 [US1] `tests/unit/deposits.test.ts`: 入力の条件（1円〜1億円の整数、メモ200文字、実在する日付）、残高（入金0件は null、共有の財布の支出を引く、立て替えは引かない、マイナスになる）、一覧の並び（日付の新しい順）。失敗を確認する
- [X] T003 [US1] `tests/e2e/deposits.spec.ts`: 入金がなければ残高を出さない、入金の記録、カレンダーの残高、支出で減る、別のメンバーの画面に反映、メンバーでない人は403。失敗を確認する
- [X] T004 [US1] `lib/validation/deposit.ts` と `lib/deposits.ts`（`listDeposits`、`getBalance`）を作る
- [X] T005 [US1] `app/api/groups/[groupId]/deposits/route.ts`（GET、POST。入金した人はメンバー限定）を作り、月の取得に `balance` を足す
- [X] T006 [US1] `components/deposit-list.tsx`、`components/deposit-form.tsx`、`app/(dashboard)/deposits/` の一覧と追加画面を作る。`components/month-calendar.tsx` に残高（一覧へのリンク）、`components/header-menu.tsx` に「入金」を足す

## Phase 4: User Story 2 - お金の出どころ (P2)

**Independent Test**: 「個人の立て替え」の支出は残高を変えない。

- [X] T007 [US2] `tests/unit/expense-validation.test.ts` と `tests/e2e/deposits.spec.ts` に足す: 初期値は共有の財布、立て替えは残高を変えず残額は減る、一覧の印、編集で直すと反映。失敗を確認する
- [X] T008 [US2] `lib/validation/expense.ts`、支出のAPI、`components/expense-form.tsx`、編集画面、`components/day-expense-list.tsx` に `fundSource` を足す

## Phase 5: User Story 3 - 入金を直す、消す (P3)

**Independent Test**: 記録した人と管理者だけが直せる。

- [ ] T009 [US3] `tests/e2e/deposits.spec.ts` に足す: 本人の編集と削除、他の一般メンバーは操作が出ず403、管理者はできる、消された入金の編集は通知、抜けた人の入金は人を変えずに保存できる。失敗を確認する
- [ ] T010 [US3] `app/api/groups/[groupId]/deposits/[depositId]/route.ts`（PATCH、DELETE）、編集画面、一覧の操作を作る

## Phase 6: Polish

- [ ] T011 `README.md` の主な機能を直し、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

T001 → US1 → US2 → US3 → T011。MVP は US1 まで。
