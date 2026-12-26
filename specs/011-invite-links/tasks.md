# Tasks: 招待リンクの管理

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

テストを先に書き、失敗を確認してから実装する（憲法II）。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: Setup

依存とスキーマの変更がないため、なし。

## Phase 2: Foundational

- [X] T001 `tests/e2e/helpers.ts` に、招待の画面を開いて「参加する」を押す `acceptInvite` を足し、招待で参加する既存のブラウザテストで使う（この時点では失敗する）

## Phase 3: User Story 1 - 未ログインでも招待から参加できる (P1) 🎯 MVP

**Independent Test**: 未ログインでリンクを開き、登録して、招待されたグループに参加できる。

- [X] T002 [US1] `tests/unit/safe-next.test.ts`（招待の画面だけを許し、外部のURLや別の画面は `/`）と `tests/e2e/invite.spec.ts`（未ログインの表示、登録して参加、ログインして参加、参加しない、参加済み、使えないリンク、`next` に外部を指定しても移らない）を書いて失敗を確認する
- [X] T003 [US1] `lib/safe-next.ts` を作り、`app/(auth)/login` の画面と処理、`app/(auth)/signup`、`components/recovery-code-login.tsx` で戻り先を引き継ぐ
- [X] T004 [US1] `lib/invites.ts` に `getInviteInfo` を足し、招待の画面を `app/invite/[token]/` に移して、状態ごとの表示と参加の操作を作る

## Phase 4: User Story 2 - 管理者がリンクを無効にする (P2)

**Independent Test**: 無効にしたリンクでは参加できず、理由が表示される。

- [X] T005 [US2] `tests/unit/invite-manage.test.ts`（発行は有効なものがあれば同じ、同時の発行でも1つ、発行し直しと無効化は管理者だけ、メンバーでない人は拒否）と `tests/e2e/invite.spec.ts` に無効化を足して失敗を確認する
- [X] T006 [US2] `lib/invites.ts` に `getActiveInvite`、`issueInvite`、`revokeInvite` を作り、`app/api/groups/[groupId]/invite/route.ts` を GET、POST、DELETE にする

## Phase 5: User Story 3 - 今のリンクを共有する (P3)

**Independent Test**: 画面を開き直しても同じリンクが出る。

- [X] T007 [US3] `tests/e2e/invite.spec.ts` に足す: 開き直しても同じ、管理者の発行し直し、一般メンバーに無効化と発行し直しが出ない。失敗を確認する
- [X] T008 [US3] `components/invite-link.tsx` と `app/(dashboard)/invite-link/page.tsx` で、今のリンクの表示、発行し直し、無効化を作る

## Phase 6: Polish

- [X] T009 `README.md` の招待の説明を直し、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

T001 → US1 → US2 → US3 → T009。MVP は US1 まで。
