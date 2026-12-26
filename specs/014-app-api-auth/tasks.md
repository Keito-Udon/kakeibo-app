# Tasks: アプリ向けのAPIと認証

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/api.md](contracts/api.md)

テストを先に書き、失敗を確認してから実装する(憲法II)。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: Setup

- [ ] T001 `prisma/schema.prisma` に `AppSession` を追加し、`RefreshToken` に `sessionId`(必須、`AppSession` を消すと一緒に消える)と `usedAt` を足して、マイグレーションを作る(data-model.md)

## Phase 2: Foundational

- [ ] T002 `lib/api/error.ts`(状態、符号、日本語の文を持つ `ApiError`)と `lib/api/route.ts`(Cookie用と鍵用の受け付け。返事は Web が `{ error: 文 }`、アプリが `{ error: { code, message } }`。想定外の失敗は500 `internal`)を作る

## Phase 3: User Story 1 - ログインして使い続けられる (P1) 🎯 MVP

**Independent Test**: APIだけで登録、ログイン、更新、ログアウトができる。

- [ ] T003 [US1] `tests/unit/app-session.test.ts`(発行、照合、15分と30日の期限、更新で古いアクセス用が無効、60秒以内の再利用は受け付ける、60秒後の再利用で端末が無効、ログアウトはその端末だけ、`sessionVersion` と削除で無効、鍵はそのまま保存しない)を書いて失敗を確認する
- [ ] T004 [US1] `tests/e2e/api-auth.spec.ts`(登録、ログイン、`GET /me`、更新、ログアウト、再設定で全端末が無効、回数制限が Web と共通)を書いて失敗を確認する
- [ ] T005 [US1] `lib/app-session.ts` を作り、`lib/account-deletion.ts` で `AppSession` も消す
- [ ] T006 [US1] ログインの確認を `lib/auth.ts` から `lib/accounts.ts` に移して両方で使う
- [ ] T007 [US1] `app/api/v1/auth/{signup,login,refresh,logout,password-reset}/route.ts` と `app/api/v1/me/route.ts`(GET)を作る

## Phase 4: User Story 2 - 毎日の記録 (P2)

**Independent Test**: APIだけでグループを作り、支出を記録して、残額と残高が合う。

- [ ] T008 [US2] `tests/e2e/api-records.spec.ts`(グループの作成と選択、月の状況、予算、支出の追加・表示・編集・削除、入金、所属していないグループは `not_member`、他人の記録は `forbidden`、入力の誤りは `invalid_input`)を書いて失敗を確認する
- [ ] T009 [US2] 今のAPIの処理を `lib/api/{groups,months,expenses,deposits}.ts` に移し、`app/api/` の該当の route はそれを呼ぶだけにする。今のテストがすべて通ることを確認して、ここでコミットする
- [ ] T010 [US2] `app/api/v1/` に `groups`、`groups/[groupId]`(GET)、`me/selected-group`、`months`、`budget`、`days`、`expenses`、`deposits` の route を作る。支出1件の GET と月の支払額を足す

## Phase 5: User Story 3 - 管理とアカウント (P3)

**Independent Test**: APIだけで招待、参加、役割の変更、除外、退出、削除ができる。

- [ ] T011 [US3] `tests/e2e/api-manage.spec.ts`(招待の発行・確認・参加・無効化、満員と無効なリンク、役割の変更、除外と `not_member`、退出、最後の1人の退出は確認が必要、予算を使うかの変更、復旧コードの作り直し、削除の下見と削除、削除後は鍵が使えない)を書いて失敗を確認する
- [ ] T012 [US3] `lib/api/{members,invites,account}.ts` を作り、今の route と server action が使う処理をそろえる
- [ ] T013 [US3] `app/api/v1/` に `groups/[groupId]`(PATCH)、`members`、`invite`、`invites/[token]`、`invites/[token]/accept`、`me`(DELETE)、`me/deletion-preview`、`me/recovery-code` の route を作る

## Phase 6: Polish

- [ ] T014 操作の記録に鍵やパスワードが出ないことを確認し、`README.md`、`docs/design/architecture.md` の4章、`docs/requirements/checklist.md` を直して、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

T001 → T002 → US1 → US2 → US3 → T014。US3 は US2 の受け付けの仕組みを使う。

## Implementation Strategy

US1 だけで、アプリのログインを作り始められる。ストーリーごとにコミットする。
