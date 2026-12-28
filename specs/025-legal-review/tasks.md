# Tasks: 規約とプライバシーポリシーの見直し

**Input**: [plan.md](plan.md)、[spec.md](spec.md)、[contracts/texts.md](contracts/texts.md)、[research.md](research.md)

各ストーリーは、テストを先に書いて失敗を確認してから実装する。

## Phase 1: User Story 1 - 自分の情報の扱いが分かる (P1)

**確認**: `/privacy` に FR-001〜005 の項目がすべてある

- [X] T001 [US1] `tests/e2e/legal.spec.ts` に、ポリシーの節と文(端末に保存する情報、招待リンクの期限、第三者への提供、安全のための対策、同意の取り下げ、開示などの請求、運営者と苦情の窓口、氏名と住所の回答)の確認を足す
- [X] T002 [US1] `app/privacy/page.tsx` を contracts/texts.md の「プライバシーポリシー」のとおりに直す

## Phase 2: User Story 2 - 困った時に連絡できる (P2)

**確認**: アプリとWeb版のメニューから、宛先と件名の入ったメールを作れる

- [X] T003 [US2] テストを直す: `tests/unit/app-menu.test.ts` の項目に「問い合わせ・通報」(「アカウントの削除」の次)、`tests/unit/app-branding.test.ts` にアプリとWeb版の宛先と件名が同じ確認、`tests/e2e/legal.spec.ts` にWeb版のメニュー(グループがある場合とない場合)の項目とアドレスの表示
- [X] T004 [US2] `lib/app-info.ts` に件名「さいふの輪 問い合わせ・通報」と `mailto:` のリンク(本文は空、利用者の情報は入れない)を足し、`mobile/src/contact.ts` を作る
- [X] T005 [US2] `components/header-menu.tsx` と `components/create-group-form.tsx` に「問い合わせ・通報」を足し、項目の下にアドレスを出す
- [X] T006 [US2] `mobile/src/menu.ts` と `mobile/components/header-menu.tsx` に項目を足し、メールを開けない場合はアドレスを表示する

## Phase 3: User Story 3 - 規約が実際の動きと合う (P3)

**確認**: 規約に今ない機能を前提にした文がなく、削除の名前がそろっている

- [X] T007 [US3] `tests/e2e/legal.spec.ts` に規約の「通報」と掲載による知らせ方、削除の名前の確認を足し、`tests/unit/app-menu.test.ts` の名前の一致の確認から削除の例外を外す
- [X] T008 [US3] `app/terms/page.tsx` を contracts/texts.md の「利用規約」のとおりに直す
- [X] T009 [US3] `components/header-menu.tsx`、`components/create-group-form.tsx`、`app/(dashboard)/delete-account/page.tsx` の「アカウント削除」を「アカウントの削除」にし、その名前で探す既存のテストも直す

## Phase 4: 仕上げ

- [X] T010 `lib/app-info.ts` の更新日を実装した日にし、`tests/e2e/legal.spec.ts` の日付を合わせる
- [X] T011 `README.md` の機能の説明と表に025を足す
- [ ] T012 quickstart.md の自動の確認を通す(利用者の `npm run dev` は止めず、E2Eは別のポートのサーバーで行う)
- [ ] T013 quickstart.md の手での確認(利用者が行う)

## Dependencies

T001 → T002、T003 → T004 → T005・T006、T007 → T008・T009、最後に T010〜T013
