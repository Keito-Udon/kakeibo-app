# Tasks: iOSアプリの土台とログイン

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[contracts/screens.md](contracts/screens.md)

処理はテストを先に書き、失敗を確認してから実装する(憲法II)。画面は quickstart.md で確認する。
コードを書く前に、SDK 58のExpoの資料を確認する。

## Phase 1: Setup

- [X] T001 `mobile/` にExpo SDK 58のアプリを作り、不要な見本を消す。`app.json` はiPhoneの縦向きのみ、仮の名前「共有家計簿」にする
- [X] T002 ルートの `tsconfig.json`、`eslint.config.mjs` の対象から `mobile/` を外し、Web版の型チェック、lint、テスト、ビルドが通ることを確認する
- [X] T003 仮の画面を1つ出して、iPhoneのExpo Goで開けることを利用者に確認してもらう

## Phase 2: Foundational

- [X] T004 `tests/unit/mobile-client.test.ts`(接続先の決定と本番の `https://` 必須、鍵を付けた要求、401で取り直して1回やり直す、同時の取り直しは1回、取り直しの401でログアウト、通信の失敗では鍵を残す、サーバーの理由の文をそのまま返す)を書いて失敗を確認する
- [X] T005 `mobile/src/api/url.ts` と `mobile/src/api/client.ts` を作る(鍵の置き場所と `fetch` は外から渡す)

## Phase 3: User Story 1 - ログインを保つ (P1) 🎯 MVP

**Independent Test**: Web版のアカウントでログインし、開き直してもログインしている。

- [X] T006 [US1] `tests/unit/mobile-session.test.ts`(起動時の状態、入れ直しで鍵を消す、ログイン、通信できなくてもログアウトで鍵を消す、無効になった場合の理由)を書いて失敗を確認する
- [X] T007 [US1] `mobile/src/auth/session.ts` と `mobile/src/auth/storage.ts` を作る
- [X] T008 [US1] `mobile/app/` にログインとホーム(仮)の画面を作る。入力欄とボタンは `mobile/components/` に置く。通信の失敗は再試行を出す

## Phase 4: User Story 2 - アカウント作成 (P2)

- [X] T009 [US2] `tests/unit/mobile-session.test.ts` に、登録で鍵を保存して復旧コードの確認の状態になることを足して失敗を確認し、実装する
- [X] T010 [US2] アカウント作成と復旧コードの画面を作る(写すボタン、控えた確認、規約とポリシーのリンク、同意の文)

## Phase 5: User Story 3 - パスワードの再設定 (P3)

- [X] T011 [US3] 再設定の処理のテストを足して失敗を確認し、実装して、画面を作る

## Phase 6: Polish

- [X] T012 `README.md`、`docs/requirements/checklist.md`、`mobile/README.md` を直し、アプリの型チェックと、Web版のlint、型チェック、全テスト、ビルドを実行する
- [X] T013 quickstart.md の手順を、利用者のiPhoneで確認してもらう(主な操作を確認。15分をまたぐ取り直しと、入れ直しは未確認)

## Dependencies

T001 → T002 → T003 → T004 → T005 → US1 → US2 → US3 → T012 → T013。

## Implementation Strategy

T003で、iPhoneで開けることを先に確かめる。開けない場合は、そこで方法を見直す。
