# Tasks: 予算を使うかどうかの選択

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

テストを先に書き、失敗を確認してから実装する（憲法II）。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: Setup

依存の追加がないため、なし。

## Phase 2: Foundational

- [ ] T001 `prisma/schema.prisma` に `BudgetPause`（groupId は `onDelete: Cascade`、fromMonth、toMonth は null 可）を追加し、移行を作って適用する

## Phase 3: User Story 1 - 予算を使わないグループを作る (P1) 🎯 MVP

**Independent Test**: 「使わない」で作ると、予算の決定画面が出ずにカレンダーに着く。

- [ ] T002 [US1] `tests/unit/optional-budget.test.ts`: 作成時の `useBudget` と期間の行、初期値は使う、予算の決定が必要かの判定、使わない場合は入金0件でも残高を返す。失敗を確認する
- [ ] T003 [US1] `tests/e2e/optional-budget.spec.ts`: 使わずに作成 → カレンダー、残高0円、残額と予算の入口がない、支出で残高が減る、予算画面を直接開くと戻る、保存は409。失敗を確認する
- [ ] T004 [US1] `lib/groups.ts`、`app/api/groups/route.ts`、`components/create-group-form.tsx` に作成時の選択を足す
- [ ] T005 [US1] `lib/budget.ts` の判定と、`lib/active-group.ts`、`app/(dashboard)/page.tsx`、予算の画面とAPI、`lib/deposits.ts`、`components/month-calendar.tsx` を合わせる

## Phase 4: User Story 2 - 管理者が後から切り替える (P2)

**Independent Test**: 切り替えると全員の表示が変わり、記録と残高は変わらない。

- [ ] T006 [US2] 上の2つのテストに足す: やめる、同じ月に戻す、後の月に戻す（繰越0円、決め直し、以前の月は変わらない、使わなかった月は残額なし）、何度も切り替える、一般メンバーは拒否。失敗を確認する
- [ ] T007 [US2] `lib/budget.ts` の `computeMonthSummary` が使わなかった期間を扱い、`lib/members.ts` に `setBudgetUse` を作る
- [ ] T008 [US2] `app/(dashboard)/members/` に設定の表示と切り替えを足し、予算の保存が409の場合はカレンダーへ戻る

## Phase 5: Polish

- [ ] T009 `README.md` の主な機能を直し、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

T001 → US1 → US2 → T009。MVP は US1 まで。
