# Tasks: プッシュ時の自動確認(CI)

**Input**: [plan.md](plan.md)、[spec.md](spec.md)、[research.md](research.md)

## Phase 1: User Story 2 - 失敗は本物の不具合を意味する (P2)

CIの結果を信用できるように、先に直す。

- [X] T001 [US2] `tests/unit/group-data-schema.test.ts` の、ログインの記録と更新用の鍵を1回の操作で作る。`tests/` の他の箇所に同じ作り方がないか確認する
- [X] T002 [US2] `npx vitest run` を5回続けて実行し、すべて成功することを確認する

## Phase 2: User Story 1 - 壊れたらすぐ分かる (P1)

**確認**: GitHubの画面で2つの仕事が成功する

- [X] T003 [US1] `playwright.config.ts` を、CIの時だけ `npm run start` を使い、起動済みのサーバーを使わないようにする
- [X] T004 [US1] `.github/workflows/ci.yml` を作る: プッシュとプルリクエストで動く、権限は `contents: read`、上限15分、Web版(PostgreSQL 17)とアプリの2つの仕事、値はその場で使い捨て

## Phase 3: 仕上げ

- [X] T005 `README.md` に、自動で確認する内容と結果の見方を足し、仕様の表に028を足す
- [X] T006 手元で lint、ビルド、型、単体テスト、ブラウザのテストを通す(利用者のサーバーは止めず、別のポートで行う)
- [X] T007 利用者の承認を得て、`028-ci-checks` をGitHubにプッシュし、2つの仕事の結果と所要時間を確認する。失敗した場合は直して繰り返す
- [X] T008 `docs/requirements/checklist.md` のCIの項目に印を付ける

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008
