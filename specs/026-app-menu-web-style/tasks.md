# Tasks: アプリのメニューをWeb版の見た目にする

**Input**: [plan.md](plan.md)、[spec.md](spec.md)、[contracts/menu.md](contracts/menu.md)、[research.md](research.md)

## Phase 1: 準備

- [X] T001 `mobile/` で `npx expo install react-native-svg lucide-react-native` を実行し、`mobile/package.json` を更新する(`--force` は使わない)

## Phase 2: User Story 1 - Web版と同じメニュー (P1)

**確認**: iPhoneでWeb版と見比べ、全項目が使える

### テスト(先に書いて、失敗を確認する)

- [X] T002 [US1] `tests/unit/app-menu.test.ts` を作る: `mobile/src/menu.ts` の項目が contracts/menu.md の順と名前である、グループがない場合は入金、メンバー、招待リンク、グループ切り替えを含まない、アプリだけの項目と「アカウントの削除」を除く名前が `components/header-menu.tsx` にある

### 実装

- [X] T003 [US1] `mobile/src/menu.ts` を作る: 項目の id、名前、移り先、グループが必要かと、グループの有無で絞る関数
- [X] T004 [US1] `mobile/app/groups.tsx` を作り、`mobile/app/_layout.tsx` のログイン後の画面に足す(所属の一覧、表示中に印、選ぶと戻る、失敗は理由を出して読み直す、戻る)
- [X] T005 [US1] `mobile/components/header-menu.tsx` を作る: ボタンの下に開く幅208の一覧、アイコンと文字、押せる高さ44以上、外側で閉じる、縦スクロール、テーマ色の選択、ログアウトは区切り線の下
- [X] T006 [US1] `mobile/components/menu-button.tsx` を「…」にし(44×44以上、読み上げは「メニュー」)、`mobile/app/index.tsx` を `HeaderMenu` に替える
- [X] T007 [US1] `mobile/components/side-menu.tsx` を削除し、参照が残っていないことを確認する

## Phase 3: 仕上げ

- [X] T008 quickstart.md の自動の確認を通す(Vitest、lint、型、書き出し、expo-doctor)
- [X] T009 `README.md` のアプリのメニューの説明を直す
- [ ] T010 quickstart.md のiPhoneでの確認(利用者が行う)

## Dependencies

T001 → T002 → T003 → T004・T005 → T006 → T007 → T008〜T010
