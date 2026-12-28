# Tasks: 表示の確認と調整

**Input**: [plan.md](plan.md)、[spec.md](spec.md)、[quickstart.md](quickstart.md)

## Phase 1: 準備

- [X] T001 `specs/029-display-check/results.md` を作る: アプリの全画面とメニュー、Web版の主な画面について、大きい文字、小さい画面、ダークモードの結果を書く表

## Phase 2: User Story 1 - 文字を大きくしても使える (P1)

**確認**: iPhoneの文字を最大にして、全画面を操作できる

- [X] T002 [US1] `tests/unit/mobile-layout.test.ts` を先に書き、`mobile/src/layout.ts` を作る: 文字の拡大率から、メニューの幅(画面の幅を超えない)、行を縦に並べるか、日付の丸の大きさを決める
- [X] T003 [US1] `mobile/components/month-grid.tsx` の日付の丸を文字に合わせ、曜日、日付、日ごとの金額に拡大の上限を付ける
- [X] T004 [P] [US1] `mobile/components/header-menu.tsx` の一覧の幅を文字に合わせ、テーマ色の名前に上限を付ける
- [X] T005 [P] [US1] `mobile/app/index.tsx` の、支出を追加と割合の行を、文字が大きい場合は縦に並べる
- [X] T006 [US1] 他の画面と部品(`mobile/app/`、`mobile/components/`)を順に見直し、横に並ぶ箇所は折り返し、固定の大きさがあれば直す

## Phase 3: User Story 2・3 - 小さい画面とダークモード (P2, P3)

**確認**: 幅375とダークモードで、はみ出さず読める

- [X] T007 [US2] `tests/e2e/display.spec.ts` を作る: 幅375・高さ667・ダークモード、長い名前と上限の金額で、主な画面が横にはみ出さない
- [X] T008 [US3] T007の画面の画像を一時的に保存して目で確認し、読めない箇所があれば直す(画像はコミットしない)

## Phase 4: 仕上げ

- [X] T009 quickstart.md の自動の確認を通す(利用者のサーバーは止めず、E2Eは別のポートで行う)
- [X] T010 `README.md` の仕様の表に029を足す
- [ ] T011 iPhoneで全画面を確認する(利用者が行う)。指摘を直し、`results.md` に記録する
- [ ] T012 `docs/requirements/checklist.md` の表示の確認の項目に印を付ける

## Dependencies

T001 → T002 → T003・T004・T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012
