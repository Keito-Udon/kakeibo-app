# Tasks: バックアップと復元の手順

**Input**: [plan.md](plan.md)、[spec.md](spec.md)、[research.md](research.md)

テストを先に書いて失敗を確認してから、実装する。

## Phase 1: 準備

- [X] T001 `npm install -D tsx` で部品を足し、`.gitignore` に `/backups/` を足す

## Phase 2: User Story 1・3 - 控えを取り、戻せることを確かめる (P1, P3)

**確認**: `npm run db:verify` が「すべて一致」と出る

- [X] T002 [US3] `tests/unit/db-files.test.ts` を書き、`scripts/db-files.ts` を作る: 日時の入った名前、一番新しい控え、30日より古いもの(控え以外のファイルは消さない)
- [X] T003 [US1] `scripts/db.ts` の `backup` と `verify` を作り、`package.json` に `db:backup`、`db:verify` を足す(データベースが止まっている場合、控えが壊れている場合は理由を出して終わる)

## Phase 3: User Story 2 - 本当に壊れた時に戻せる (P2)

**確認**: 練習で利用中への復元を行い、内容が戻る

- [X] T004 [US2] `tests/unit/account-deletion.test.ts` に、パスワードなしで同じ削除をする `eraseAccount` の確認を足し、`lib/account-deletion.ts` を分ける(`deleteAccount` の動きは変えない)
- [X] T005 [US2] `scripts/db.ts` の `restore` を作り、`package.json` に `db:restore` を足す(plan.md の1〜6の順)
- [X] T006 [US2] `docs/operations/backup.md` を書く: 控えの取り方、確認、復元、削除したアカウント、戻ってしまうもの、本番で追加すること

## Phase 4: 仕上げ

- [X] T007 `README.md` に手順書への案内と仕様の表を足し、quickstart.md の控えと確認を実行し、自動の確認を通す
- [X] T008 利用者が手順書に沿って、控え、確認、利用中への復元を自分で実行する
- [X] T009 `docs/requirements/checklist.md` の「バックアップから実際に復元してみる」に印を付ける

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009
