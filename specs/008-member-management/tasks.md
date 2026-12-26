# Tasks: メンバーの管理

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

テストを先に書き、失敗を確認してから実装する（憲法II）。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: Setup

依存とスキーマの変更がないため、なし。

## Phase 2: Foundational

- [X] T001 `lib/group-data.ts` に、グループをデータごと削除する処理（支出、入金、予算、招待リンク、所属、グループ）を移し、`lib/account-deletion.ts` から使う。既存の `tests/unit/account-deletion.test.ts` が通ることを確認する

## Phase 3: User Story 1 - 一覧と退出 (P1) 🎯 MVP

**Independent Test**: 退出した人はグループを見られず、残った人の金額と残額は変わらない。

- [X] T002 [US1] `tests/unit/members.test.ts`: 一覧は参加の順で役割つき／退出で所属が消え記録は残る／他にメンバーがいる唯一の管理者は退出できない／最後の1人は削除の確認がないと断り、あればグループが消える／管理者2人の同時退出で管理者が残る。`tests/unit/member-shares.test.ts`: 抜けた人は「ニックネーム（退出）」の行（`colorIndex: -1`）、削除した人は1件にまとめる。失敗を確認する
- [X] T003 [US1] `tests/e2e/members.spec.ts`: メニューから一覧、唯一の管理者の退出の拒否、一般メンバーの退出、退出後は見られない、内訳の「（退出）」。失敗を確認する
- [X] T004 [US1] `lib/members.ts` に `listMembers` と `leaveGroup` を作る。グループの行を `FOR UPDATE` で固定して確認する
- [X] T005 [US1] `app/(dashboard)/members/` に `page.tsx`、`actions.ts`、一覧の部品を作り、`components/header-menu.tsx` に「メンバー」を足す
- [X] T006 [US1] `lib/member-spending.ts` で、抜けた人を1人ずつ表示する
- [X] T007 [US1] `lib/fetcher.ts` で、取得が403なら `/` へ移る

## Phase 4: User Story 2 - 管理者を指定する (P2)

**Independent Test**: 別の人を管理者にした後、自分が退出できる。

- [ ] T008 [US2] `tests/unit/members.test.ts` と `tests/e2e/members.spec.ts` に足す: 管理者にする、戻す（自分を含む）、唯一の管理者は戻せない、一般メンバーは拒否、互いに同時に戻しても管理者が残る。失敗を確認する
- [ ] T009 [US2] `lib/members.ts` に `setRole`、`app/(dashboard)/members/` に「管理者にする」「一般に戻す」を足す

## Phase 5: User Story 3 - 除外 (P3)

**Independent Test**: 除外された人はグループを見られず、古い招待リンクで戻れない。

- [ ] T010 [US3] `tests/unit/members.test.ts` と `tests/e2e/members.spec.ts` に足す: 除外、招待リンクの無効化、一般メンバーと自分自身の除外は拒否、二重の除外は成功、除外された人の画面の切り替わり、再参加は一般メンバー。失敗を確認する
- [ ] T011 [US3] `lib/members.ts` に `removeMember`、`app/(dashboard)/members/` に「除外」と無効化の表示を足す

## Phase 6: User Story 4 - 権限と人数 (P4)

**Independent Test**: 一般メンバーは他人の支出を編集も削除もできない。

- [ ] T012 [US4] `tests/unit/permissions.test.ts`、`tests/unit/invite-limit.test.ts`（51人目は断る、すでにメンバーなら通る、同時の参加でも50人まで）を書く。`tests/e2e/expense-sharing.spec.ts` など他人の支出を変える既存テストを新しい決まりに直し、拒否（403）の確認を足す。失敗を確認する
- [ ] T013 [US4] `lib/permissions.ts` を作り、支出の PATCH と DELETE で確認する。`lib/expenses.ts` と days の取得で `canModify` を返し、`components/day-expense-list.tsx` で操作を隠す。編集画面は権限がなければ一覧へ戻す
- [ ] T014 [US4] `lib/invites.ts` に50人の上限を足し、固定した後で招待を読み直す。`app/(dashboard)/invite/[token]/page.tsx` と `app/api/invite/[token]/route.ts` で満員を表示する

## Phase 7: Polish

- [ ] T015 `README.md` の主な機能を直し、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

T001 → US1 → US2 → US3 → US4 → T015。MVP は US1 まで。
ただし、US1だけでは唯一の管理者が退出できないため、公開するのは US2 以降とする。
