# Tasks: アプリでの毎日の記録

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

処理はテストを先に書き、失敗を確認してから実装する(憲法II)。画面は quickstart.md で確認する。
コードを書く前に、SDK 58のExpoの資料を確認する。サーバーは変えない。

## Phase 1: Foundational

- [X] T001 `tests/unit/mobile-records-dates.test.ts`(日本時間の今日、月の移動、マス目がWeb版の `lib/calendar.ts`、`lib/date.ts` と同じ、金額の表示がWeb版の `lib/format.ts` と同じ)を書いて失敗を確認する
- [X] T002 `mobile/src/records/dates.ts` と `mobile/src/records/format.ts` を作る

## Phase 2: User Story 1 - カレンダーを見る (P1) 🎯 MVP

**Independent Test**: Web版で記録した支出が、アプリのカレンダーと日の一覧に同じ値で出る。

- [X] T003 [US1] `tests/unit/mobile-records.test.ts`(月の内容、日の一覧、グループがない場合)を書いて失敗を確認し、`mobile/src/records/api.ts` を作る
- [X] T004 [US1] `mobile/components/month-grid.tsx` と、定期的な読み直し(画面を表示していて前面の間、5秒ごと)の `mobile/src/use-refresh.ts` を作る
- [X] T005 [US1] `mobile/app/menu.tsx` に今のホームの内容を移し、`mobile/app/index.tsx` をカレンダーにする
- [X] T006 [US1] `mobile/app/day/[date].tsx` と `mobile/app/members/[yearMonth].tsx` を作る

## Phase 3: User Story 2 - 支出を記録する (P1)

**Independent Test**: アプリで追加、編集、削除した支出が、Web版にも反映される。

- [X] T007 [US2] `tests/unit/mobile-records.test.ts` に、支出の追加、表示、編集、削除、支払者の候補(抜けた人の記録は元の人を残す)、空欄や整数でない金額は送らない、通信の失敗の扱いを足して失敗を確認し、実装する
- [X] T008 [US2] `mobile/app/expense.tsx`(追加と編集、権限がなければ表示だけ、削除の確認)と、選択肢の部品 `mobile/components/choices.tsx` を作る

## Phase 4: User Story 3 - 予算を決める (P2)

**Independent Test**: アプリで作ったグループで予算を決め、残額が出る。

- [X] T009 [US3] 予算の決定のテストを足して失敗を確認し、実装して、`mobile/app/budget/[yearMonth].tsx` を作る。`needsBudgetDecision` が真ならカレンダーから移る

## Phase 5: User Story 4 - 入金を記録する (P3)

**Independent Test**: 入金を記録すると残高が増える。

- [X] T010 [US4] 入金の一覧、追加、編集、削除のテストを足して失敗を確認し、実装する
- [X] T011 [US4] `mobile/app/deposits.tsx` と `mobile/app/deposit.tsx` を作る

## Phase 6: Polish

- [X] T012 `README.md`、`mobile/README.md`、`docs/requirements/checklist.md` を直し、アプリの型チェックと、Web版のlint、型チェック、全テスト、ビルドを実行する。アプリの処理を実際のサーバーにつないで確認する
- [ ] T013 quickstart.md の手順を、利用者のiPhoneで確認してもらう

## Dependencies

T001 → T002 → US1 → US2 → US3 → US4 → T012 → T013。US3とUS4は、US1の後ならどちらからでもよい。

## Implementation Strategy

US1で表示を確かめてから、記録の操作を足す。
