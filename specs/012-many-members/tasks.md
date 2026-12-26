# Tasks: 多人数の表示

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

テストを先に書き、失敗を確認してから実装する（憲法II）。コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1〜2: Setup / Foundational

依存とデータの変更がないため、なし。

## Phase 3: User Story 1 - 人数が多くてもカレンダーが読める (P1) 🎯 MVP

**Independent Test**: 20人のグループで、支払額の欄が5件までになる。

- [X] T001 [US1] `tests/unit/member-summary.test.ts`（5件以下は全件、6件以上は5件と残りの件数・合計）と `tests/e2e/many-members.spec.ts`（20人のグループで5件と「ほか15人」、月の移動、幅375pxで欄の高さがカレンダーの高さ程度に収まる、5人以下は「ほか」がない）を書いて失敗を確認する
- [X] T002 [US1] `lib/member-summary.ts` を作り、`components/member-spending.tsx` と `components/month-calendar.tsx` で上位5件と「ほか」を表示する

## Phase 4: User Story 2 - 全員の支払額を確認する (P2)

**Independent Test**: 一覧に全員の名前と金額が省略されずに出る。

- [X] T003 [US2] `tests/e2e/many-members.spec.ts` に足す: 「ほか」から一覧へ、全員の件数と月の合計、長いニックネームがはみ出さない、他のメンバーの変更の反映、戻る、メンバーでない人は見られない。失敗を確認する
- [X] T004 [US2] `components/member-spending-list.tsx` と `app/(dashboard)/months/[yearMonth]/members/page.tsx` を作る

## Phase 5: Polish

- [X] T005 `README.md` の主な機能を直し、quickstart.md の確認、lint、型チェック、全テスト、ビルドを実行する

## Dependencies

US1 → US2 → T005。US1だけでは残りの人の金額を見る方法がないため、公開するのは US2 の完了後とする。
