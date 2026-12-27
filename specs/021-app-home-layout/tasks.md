# Tasks: アプリのカレンダー画面とメニューの見直し

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[contracts/screens.md](contracts/screens.md)、[quickstart.md](quickstart.md)

画面の外の処理はテストを先に書き、失敗を確認してから実装する(憲法II)。画面は quickstart.md で確認する。
コードを書く前に、SDK 58の資料と型定義を確認する。サーバーとWeb版は変えない。

## Phase 1: User Story 1 - カレンダーの上でメニューを開く (P1) 🎯 MVP

**Independent Test**: 右上のボタンからメニューを開き、各項目へ移れて、閉じるとカレンダーに戻る。

- [X] T001 [US1] `mobile/components/menu-button.tsx`(三本線、44×44以上、読み上げは「メニュー」)を作り、`mobile/components/screen.tsx` に上の行と重ねる場所を足す
- [X] T002 [US1] `mobile/components/side-menu.tsx` を作る: 右から幅約8割で重ね、背景を押すと閉じる。今の `menu.tsx` の項目、読み込み、グループの切り替え(失敗は開いたまま理由を出す)を移し、項目を押したら閉じてから移る
- [X] T003 [US1] `mobile/app/index.tsx` でメニューを開閉し、切り替えた後は前の内容を消して読み直す。`mobile/app/menu.tsx` を削除し、`mobile/app/_layout.tsx` から外し、`mobile/app/recovery-code-new.tsx` の「メニューに戻る」を「カレンダーに戻る」にする

## Phase 2: User Story 2 - すっきりしたカレンダー画面 (P2)

**Independent Test**: ボタンと割合の表示が画面より狭く、間に空白がある。

- [X] T004 [US2] `mobile/app/index.tsx` で、支出を追加を中央の約6割の幅にし、高さ50の空白を置き、割合の表示と「全員を見る」を中央の約8割(最大320)にする

## Phase 3: User Story 3 - 本日の豆知識 (P3)

**Independent Test**: 同じ日は同じ文、翌日は別の文。

- [X] T005 [US3] `tests/unit/mobile-tips.test.ts`(30件で重複がない、同じ日は同じ、翌日は次の文、30日で一巡、月と年をまたいでも続く)を書いて失敗を確認し、`mobile/src/tips.ts` を作る
- [X] T006 [US3] `mobile/components/daily-tip.tsx`(「本日の豆知識」、全文を表示、押しても何も起きない)を作り、`mobile/app/index.tsx` の上の行の左に置く

## Phase 4: 仕上げ

- [X] T007 `mobile/README.md`、`README.md` を直し、アプリの型チェック、expo-doctor、Web版のlint、型チェック、全テストを実行する
- [X] T008 quickstart.md の手順を、利用者のiPhoneで確認してもらう

## Dependencies

US1 → US2 → US3 → T007 → T008。US2とUS3は、US1の上の行を使う以外は互いに依存しない。

## Implementation Strategy

US1で、いちばん気になっていたメニューが直る。続けてUS2、US3を足す。
