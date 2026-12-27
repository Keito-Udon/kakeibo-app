# Tasks: アプリでのグループ作成と招待

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

処理はテストを先に書き、失敗を確認してから実装する(憲法II)。画面は quickstart.md で確認する。
コードを書く前に、SDK 58のExpoの資料を確認する。サーバーは変えない。

## Phase 1: User Story 1 - グループを作る (P1) 🎯 MVP

**Independent Test**: アプリで登録した直後にグループを作り、ホームにグループ名が出る。

- [X] T001 [US1] `tests/unit/mobile-groups.test.ts` に、ホームの内容の組み立て(選択中のグループ、なければ先頭、グループなし)と作成(空欄は送らない、断る理由をそのまま返す)のテストを書いて失敗を確認する
- [X] T002 [US1] `mobile/src/groups/api.ts` を作る
- [X] T003 [US1] `mobile/app/group-new.tsx` を作り、`mobile/app/_layout.tsx` に足す。`mobile/app/index.tsx` は表示のたびに読み直し、グループがない場合は作成の入口を出す

## Phase 2: User Story 2 - 招待リンクを送る (P2)

**Independent Test**: 発行したリンクを共有し、開き直しても同じリンクが出る。

- [X] T004 [US2] `tests/unit/mobile-groups.test.ts` に招待の確認、発行、発行し直し、無効化のテストを足して失敗を確認し、`mobile/src/groups/api.ts` に実装する
- [X] T005 [US2] `mobile/app/invite.tsx`(表示、共有、コピー、管理者だけの発行し直しと無効化、実行前の確認)を作り、ホームから開けるようにする

## Phase 3: User Story 3 - 貼り付けて参加する (P2)

**Independent Test**: 別のアカウントで、受け取ったリンクを貼り付けて参加する。

- [X] T006 [US3] `tests/unit/mobile-invite-link.test.ts`(URL全体、前後に説明の文や空白、値だけ、リンクでない文字)を書いて失敗を確認し、`mobile/src/groups/invite-link.ts` を作る
- [X] T007 [US3] `tests/unit/mobile-groups.test.ts` に参加の前の確認と参加のテストを足して失敗を確認し、実装する
- [X] T008 [US3] `mobile/app/group-join.tsx` を作り、ホームから開けるようにする

## Phase 4: User Story 4 - 切り替える (P3)

**Independent Test**: 切り替えてから開き直しても、同じグループが出る。

- [X] T009 [US4] `tests/unit/mobile-groups.test.ts` に切り替え(所属していない場合は読み直す)のテストを足して失敗を確認し、実装して、`mobile/app/index.tsx` に切り替えを足す

## Phase 5: Polish

- [ ] T010 `README.md`、`mobile/README.md`、`docs/requirements/checklist.md` を直し、アプリの型チェックと、Web版のlint、型チェック、全テスト、ビルドを実行する
- [ ] T011 quickstart.md の手順を、利用者のiPhoneで確認してもらう

## Dependencies

US1 → US2 → US3 → US4 → T010 → T011。US3の参加の確認には、US2のリンクを使う。

## Implementation Strategy

US1だけで、アプリで登録した人が先に進めるようになる。
