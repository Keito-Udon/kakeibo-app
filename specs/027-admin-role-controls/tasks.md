# Tasks: 管理者の操作を分かりやすくする

**Input**: [plan.md](plan.md)、[spec.md](spec.md)

テストを先に直して失敗を確認してから、実装する。

## Phase 1: User Story 1 - 管理者が他のメンバーの役割を変える (P1)

**確認**: 管理者には他の人の役割を変える操作だけが出て、自分は一般にできない

### サーバー

- [X] T001 [US1] `tests/unit/members.test.ts` を直す: 管理者は自分を一般にできない(他に管理者がいても)、他の管理者は一般にできる、同時に相手を一般にしても管理者が1人残る
- [X] T002 [US1] `lib/members.ts` の `setRole` で、自分を一般にする操作を「自分は一般にできません。他の管理者に依頼してください」と断り、届かなくなる確認を消す

### 画面

- [X] T003 [US1] テストを書く: `tests/unit/mobile-roles.test.ts`(新規。管理者かと本人かで出る操作)、`tests/e2e/members.spec.ts`(1人の時の案内、自分の「一般に戻す」がない、引き継ぎは相手が戻す手順)
- [X] T004 [US1] `app/(dashboard)/members/member-list.tsx` で、自分の「一般に戻す」をなくし、自分1人の管理者に「他のメンバーが参加すると、管理者に指定できます」を出す
- [X] T005 [US1] `mobile/src/account/roles.ts` を作り、`mobile/app/members.tsx` を同じ動きにする

## Phase 2: 仕上げ

- [X] T006 `README.md` の管理者の説明と仕様の表を直す
- [ ] T007 quickstart.md の自動の確認を通す(利用者の `npm run dev` は止めず、E2Eは別のポートで行う)
- [ ] T008 quickstart.md の手での確認(利用者が行う)

## Dependencies

T001 → T002 → T003 → T004・T005 → T006 → T007 → T008
