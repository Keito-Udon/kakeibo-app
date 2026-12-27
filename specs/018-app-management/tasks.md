# Tasks: アプリでのメンバー管理とアカウント削除

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

処理はテストを先に書き、失敗を確認してから実装する(憲法II)。画面は quickstart.md で確認する。
コードを書く前に、SDK 58のExpoの資料を確認する。サーバーは変えない。

## Phase 1: User Story 1 - アカウントを削除する (P1) 🎯 MVP

**Independent Test**: テスト用のアカウントを削除し、同じログインIDでログインできない。

- [X] T001 [US1] `tests/unit/mobile-account.test.ts`(消えるグループの確認、削除の後は端末の鍵が消えて「削除しました」の未ログイン、違うパスワードではログインしたまま、空欄は送らない)を書いて失敗を確認する
- [X] T002 [US1] `mobile/src/account/api.ts` を作り、`mobile/src/auth/session.ts` に削除を足す
- [X] T003 [US1] `mobile/app/delete-account.tsx` を作り、メニューから開けるようにする

## Phase 2: User Story 2 - メンバーを見て退出する (P2)

**Independent Test**: 一般メンバーで退出し、そのグループが表示されなくなる。

- [X] T004 [US2] `tests/unit/mobile-account.test.ts` に、一覧の読み込み(役割と自分)と退出(自分1人の場合だけ削除の確認を付ける、ただ1人の管理者の理由)のテストを足して失敗を確認し、実装する
- [X] T005 [US2] 全員の支払額の画面を `mobile/app/spending/[yearMonth].tsx` に移し、`mobile/app/members.tsx` に一覧と退出を作る

## Phase 3: User Story 3 - 管理者の操作 (P3)

**Independent Test**: 役割の変更、除外、予算の切り替えがWeb版にも反映される。

- [X] T006 [US3] 役割の変更、除外、予算の切り替えのテストを足して失敗を確認し、実装する
- [X] T007 [US3] `mobile/app/members.tsx` に、管理者だけの操作と確認を足す

## Phase 4: User Story 4 - 復旧コードを作り直す (P4)

**Independent Test**: 作り直したコードで再設定できる。

- [X] T008 [US4] 作り直しのテストを足して失敗を確認し、実装して、`mobile/app/recovery-code-new.tsx` を作る

## Phase 5: Polish

- [ ] T009 `README.md`、`mobile/README.md`、`docs/requirements/checklist.md` を直し、アプリの型チェックと、Web版のlint、型チェック、全テスト、ビルドを実行する。アプリの処理を実際のサーバーにつないで確認する
- [ ] T010 quickstart.md の手順を、利用者のiPhoneで確認してもらう

## Dependencies

US1 → US2 → US3 → US4 → T009 → T010。US4は、他のストーリーに依存しない。

## Implementation Strategy

審査で必須の削除を先に作る。
