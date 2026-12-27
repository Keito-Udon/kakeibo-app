# Tasks: アプリのテーマ色の変更

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[contracts/screens.md](contracts/screens.md)、[quickstart.md](quickstart.md)

画面の外の処理はテストを先に書き、失敗を確認してから実装する(憲法II)。画面は quickstart.md で確認する。
コードを書く前に、SDK 58の `expo-file-system` の型定義を確認する。サーバーとWeb版は変えない。

## Phase 1: 土台

- [X] T001 `tests/unit/mobile-theme.test.ts`(6色で名前が重ならない、最初は緑、白と `#f6f7f9` に対する明暗の比が4.5以上、知らない値や読み込みの失敗は緑、変更は購読者に伝わる、保存に失敗しても色は変わる)を書いて失敗を確認し、`mobile/src/theme/themes.ts` と `mobile/src/theme/store.ts` を作る

## Phase 2: User Story 1 - 好きな色に変える (P1) 🎯 MVP

**Independent Test**: メニューで青を選ぶと、どの画面にも緑が残らない。

- [X] T002 [US1] `mobile/components/theme.ts` から `primary` を外して `useAccent()` を足し、`mobile/components/` と `mobile/app/` の緑を使う場所をすべて直す(型チェックで残りがないことを確認する)
- [X] T003 [US1] `mobile/components/side-menu.tsx` に「テーマ色」(6色の丸と名前、今の色に「✓」、44以上、選択中を読み上げる)を足す

## Phase 3: User Story 2 - 選んだ色が残る (P2)

**Independent Test**: アプリを開き直しても、同じ色になる。

- [X] T004 [US2] `mobile/components/theme.ts` で、`expo-file-system` の書類の場所に色の名前を保存し、起動の時に同期で読む

## Phase 4: 仕上げ

- [X] T005 `README.md` と `mobile/README.md` を直し、アプリの型チェック、expo-doctor、アプリの組み立て、Web版のlint、型チェック、全テストを実行する
- [X] T006 quickstart.md の手順を、利用者のiPhoneで確認してもらう

## Dependencies

T001 → US1 → US2 → T005 → T006。

## Implementation Strategy

US1で色が変えられる。US2で、開き直しても残る。
