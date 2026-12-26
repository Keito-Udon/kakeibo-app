---
description: "Task list for 005-postgres-group-data"
---

# Tasks: データベース移行とグループ利用の土台

**Input**: `specs/005-postgres-group-data/` の spec.md, plan.md, research.md, data-model.md, quickstart.md

**Tests**: 憲法の原則II（テストファースト）により、挙動のテストは実装の前に書き、失敗を確認する。

## Phase 1: Setup

- [X] T001 Docker Desktop の起動を確認し、切り替え前の状態を記録する: `npm run lint`、`npm run test`、`npm run test:e2e` を SQLite のまま実行し、結果を `specs/005-postgres-group-data/quickstart.md` の末尾に追記する
- [X] T002 [P] `docker-compose.yml` を作る: `postgres:17`、ポートは `127.0.0.1:5432:5432`、ユーザー・パスワード・DB名は開発用の `kakeibo`、名前付きボリュームでデータを保持、healthcheck は `pg_isready`
- [X] T003 [P] `.env.example` の `DATABASE_URL` を `postgresql://kakeibo:kakeibo@127.0.0.1:5432/kakeibo` にし、`.env` の `DATABASE_URL` の行だけを同じ値に置き換える（他の行は表示も変更もしない）

## Phase 2: Foundational

追加なし（切り替えそのものが US1）。

## Phase 3: User Story 1 - 新しいデータベースで今までどおり使う (P1) 🎯 MVP

**Independent Test**: 空のDBで、既存の自動テストがすべて通る。

- [X] T004 [US1] `prisma/schema.prisma` の `datasource db` の provider を `postgresql` に変える（モデルは変えない）
- [X] T005 [US1] `prisma/migrations/` の古い3件と `migration_lock.toml` を削除し、`docker compose up -d` の後、`npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script` の出力を `prisma/migrations/<日時>_init/migration.sql` に保存する。`migration_lock.toml` は `provider = "postgresql"` で作り直す
- [X] T006 [US1] `npx prisma migrate deploy` と `npx prisma generate` を実行し、`npm run test` と `npm run test:e2e` がすべて通ることを確認する。`prisma/dev.db` は削除しない

**Checkpoint**: 現行版が PostgreSQL で今までどおり動く。

## Phase 4: User Story 2 - グループに管理者がいる (P2)

**Independent Test**: 作成者は ADMIN、招待で参加した人は MEMBER。

- [X] T007 [US2] `tests/unit/group-roles.test.ts` を作り、失敗を確認する: `lib/groups.ts` の `createGroup(userId, name)` で作ると作成者が `ADMIN` で選択中グループになる。`lib/invites.ts` の `joinGroupByToken` で参加した人は `MEMBER`。管理者が自分の招待リンクを開いても `ADMIN` のまま
- [X] T008 [US2] `prisma/schema.prisma` に `enum GroupRole { ADMIN MEMBER }` と `GroupMember.role GroupRole @default(MEMBER)` を追加し、マイグレーションを作る
- [X] T009 [US2] `lib/groups.ts` に `createGroup(userId, name)` を追加し（作成者は `ADMIN`、`selectedGroupId` を更新、ログ `group.create`）、`app/api/groups/route.ts` から呼ぶ。T007 が通ることを確認する

## Phase 5: User Story 3 - 後続の機能が使うデータの入れ物 (P3)

**Independent Test**: 各項目を保存して読み出せ、既定値が入る。

- [ ] T010 [US3] `tests/unit/group-data-schema.test.ts` を作り、失敗を確認する: `Group.useBudget` の既定は `true`、`ExpenseRecord.fundSource` の既定は `WALLET`、`User.deletedAt` と `User.recoveryCodeHash` は未指定なら `null`、`Deposit`（`memo` の既定は `""`）、`RefreshToken`（`tokenHash` は重複不可、ユーザー削除で一緒に消える）を保存して読み出せる
- [ ] T011 [US3] `prisma/schema.prisma` に data-model.md のとおり追加する: `Group.useBudget Boolean @default(true)`、`enum FundSource { WALLET PERSONAL }` と `ExpenseRecord.fundSource @default(WALLET)`、`User.deletedAt DateTime?`、`User.recoveryCodeHash String?`、`Deposit`（`@@index([groupId, depositedOn])`、`depositedOn` は `"YYYY-MM-DD"`）、`RefreshToken`（`onDelete: Cascade`）。マイグレーションを作り、T010 が通ることを確認する

## Phase 6: Polish

- [ ] T012 [P] `README.md` の技術スタック（DB）とセットアップ手順を、Docker Compose と PostgreSQL に更新する
- [ ] T013 [P] `docs/deployment.md` の冒頭に、SQLite 前提の手順は使えず、本番手順は後で作り直すことを明記する
- [ ] T014 `specs/005-postgres-group-data/quickstart.md` の確認を通しで行う（`docker compose down -v` からの準備を含む。`down -v` で消えるのはこの機能で作る開発用DBだけであることを確認してから実行する）。`npm run lint`、`npm run test`、`npm run test:e2e`、`npm run build` を実行する

## Dependencies & Execution Order

T001 → T002・T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012・T013 → T014

- US2 と US3 は US1 の後。どちらも `prisma/schema.prisma` を変えるため、順番に行う
- 並行できるのは T002・T003 と T012・T013

## Implementation Strategy

まず US1 まで（T001〜T006）で止めて確認し、コミットする。続けて US2、US3 の順に、それぞれコミットする。
