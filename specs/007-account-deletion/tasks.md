# Tasks: アカウント削除

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

テストを先に書き、失敗を確認してから実装する（憲法II）。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: Setup

依存とスキーマの変更がないため、なし。

## Phase 2: Foundational

- [X] T001 `lib/deleted-user.ts` を作る。定数: 表示名 `退会したユーザー`、内訳の行の userId `deleted`、削除後の loginId `deleted:<利用者のID>`
- [X] T002 `lib/rate-limit.ts` の `limiters.reissue` を `confirm` に改名し（15分に10回、キーは利用者ID）、`app/api/me/recovery-code/route.ts` を合わせる

## Phase 3: User Story 1 - 自分のアカウントを削除する (P1) 🎯 MVP

**Independent Test**: 削除後、同じIDとパスワードでログインできない。

- [X] T003 [US1] `tests/unit/account-deletion.test.ts`: 違うパスワードは何も変えない／削除後の値（loginId は `deleted:<ID>`、displayName は `退会したユーザー`、passwordHash は空文字、recoveryCodeHash と selectedGroupId は null、deletedAt あり、sessionVersion +1）／RefreshToken と所属が消える／同じログインIDで登録できる／二重の実行は1回分。失敗を確認する
- [X] T004 [US1] `tests/e2e/delete-account.spec.ts`: メニューから削除して `/login?deleted=1` の表示、ログインできない、違うパスワードの表示、別の端末がログイン画面に戻る、グループ未参加でも削除できる。失敗を確認する
- [X] T005 [US1] `lib/account-deletion.ts`: `deleteAccount(userId, password)` を作る。1つのトランザクションで、利用者の行、所属グループの行（ID順）を `FOR UPDATE` で固定してから、data-model.md の通りに更新する。違うパスワードは false。`user.delete` を記録する（個人の情報は入れない）
- [X] T006 [US1] `app/(dashboard)/delete-account/` に `page.tsx`（説明、戻るリンク `/`）、フォーム（`delete-password`、`delete-submit`、`delete-error`）、`actions.ts` を作る。回数制限は `limiters.confirm`。成功したら `signOut` で `/login?deleted=1` へ移る
- [X] T007 [US1] `app/(auth)/login/page.tsx` に、`?deleted=1` のとき「アカウントを削除しました」を表示する
- [X] T008 [US1] 入口を足す: `components/header-menu.tsx` に「アカウント削除」、`components/create-group-form.tsx` はグループがない場合（`backHref` が null）にリンクを出す

## Phase 4: User Story 2 - 記録と残額が変わらない (P2)

**Independent Test**: 削除の前後で金額と残額が同じで、名前が「退会したユーザー」になる。

- [ ] T009 [US2] `tests/unit/member-spending.test.ts` に、メンバーでない支払者の合計が1件にまとまる（0円なら出ない、割合の合計に含む）テストを足す。`tests/e2e/delete-account.spec.ts` に、支出の表示、内訳、残額、支払者を変えない編集、新しい支出の候補に出ないことを足す。失敗を確認する
- [ ] T010 [US2] `lib/member-spending.ts` で、メンバーでない支払者を1件（`colorIndex: -1`）にまとめ、`components/member-spending.tsx` で灰色にする
- [ ] T011 [US2] `app/api/groups/[groupId]/expenses/[expenseId]/route.ts` は `paidById` が元の値と同じなら受け付け、`app/(dashboard)/expenses/[expenseId]/edit/page.tsx` は元の支払者を候補に足す

## Phase 5: User Story 3 - 管理者とグループの後始末 (P3)

**Independent Test**: 唯一の管理者を削除すると最も早いメンバーが管理者になり、1人だけのグループは消える。

- [ ] T012 [US3] `tests/unit/account-deletion.test.ts` に足す: 管理者の引き継ぎ（joinedAt、id の順）／他に管理者がいれば変えない／1人だけのグループは支出、入金、予算、招待リンクごと消える／管理者2人の同時削除で管理者が残る／削除と参加が同時でも矛盾しない。失敗を確認する
- [ ] T013 [US3] `lib/account-deletion.ts` に、管理者の引き継ぎ、空のグループの削除、消えるグループの一覧を足し、`app/(dashboard)/delete-account/page.tsx` に一覧を表示する（`delete-group-names`）
- [ ] T014 [US3] `lib/invites.ts` と `lib/groups.ts` の参加・作成は、利用者が削除済みでないことを同じトランザクションで確認する。参加先が消えていた場合は `InviteNotFoundError`

## Phase 6: Polish

- [ ] T015 `README.md` の主な機能に削除を足し、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

T001、T002（並行可）→ US1 → US2 → US3 → T015。MVP は US1 まで。
ただし US1 の時点では1人だけのグループが残るため、公開するのは US3 の完了後とする。
