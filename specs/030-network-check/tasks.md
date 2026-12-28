# Tasks: 通信が遅い時と切れた時の確認

**Input**: [plan.md](plan.md)、[spec.md](spec.md)、[data-model.md](data-model.md)、[contracts/api.md](contracts/api.md)

テストを先に書いて失敗を確認してから、実装する。

## Phase 1: 土台

- [ ] T001 `prisma/schema.prisma` の ExpenseRecord と Deposit に `requestId String?` と `@@unique([groupId, createdById, requestId])` を足し、移行のファイルを作って開発用のデータベースに反映する
- [ ] T002 `tests/unit/request-id.test.ts` を先に書き、`lib/request-id.ts` を作る: 英数字と `-` の16〜64文字で、毎回違う

## Phase 2: User Story 1 - 記録が失われず、二重にもならない (P1)

**確認**: 返事が届かない保存を送り直しても1件

- [ ] T003 [US1] `tests/unit/duplicate-create.test.ts` を書く: 同じ番号は1件で内容は新しいほう、同時に2回でも1件、番号なしと違う番号は別の記録、他の人の同じ番号は別、不正な番号は断る。支出と入金の両方
- [ ] T004 [US1] `lib/validation/` と `lib/api/expenses.ts`、`lib/api/deposits.ts` で同じ番号を1件にし、送り直しを記録に残す(回数の上限には数えない)
- [ ] T005 [US1] `tests/e2e/network.spec.ts` を書く: 返事が届かない保存の後にもう一度保存して1件、通信なしでは入力が残り通信の失敗の文が出る
- [ ] T006 [US1] `components/expense-form.tsx`、`components/deposit-form.tsx` で番号を送り、通信の失敗と入力の誤りの文を分ける(失敗の文で一覧の確認を促す)
- [ ] T007 [US1] `tests/unit/mobile-records.test.ts` に番号を送る確認を足し、`mobile/src/records/api.ts`、`mobile/app/expense.tsx`、`mobile/app/deposit.tsx` を同じ動きにする

## Phase 3: User Story 2・3 - つながらない時と遅い時 (P2, P3)

**確認**: 読み込みの表示のまま止まらず、やり直せる

- [ ] T008 [US3] `tests/unit/fetcher.test.ts` を書き、`lib/fetcher.ts` に15秒の打ち切りを足して、画面が直接呼んでいる通信もこれを使う
- [ ] T009 [US2] `tests/e2e/network.spec.ts` に足してから、Web版の一覧に取得の失敗と再試行を出し、`app/(dashboard)/error.tsx` で操作の失敗を受ける
- [ ] T010 [US2] `mobile/components/error-notice.tsx` と各画面で、古い内容の可能性を示し、再試行がない読み込みの失敗をなくす

## Phase 4: 仕上げ

- [ ] T011 `README.md` の機能の説明と仕様の表を直し、`specs/030-network-check/results.md` に画面ごとの結果を書く
- [ ] T012 quickstart.md の自動の確認を通す(利用者のサーバーは止めず、E2Eは別のポートで行う)
- [ ] T013 quickstart.md のiPhoneでの確認(利用者が行う)
- [ ] T014 `docs/requirements/checklist.md` の通信の確認の項目に印を付ける

## Dependencies

T001・T002 → T003 → T004 → T005 → T006・T007 → T008 → T009・T010 → T011 → T012 → T013 → T014
