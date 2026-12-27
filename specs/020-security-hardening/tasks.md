# Tasks: セキュリティの強化

**Input**: [spec.md](spec.md)、[plan.md](plan.md)、[research.md](research.md)、[data-model.md](data-model.md)、[quickstart.md](quickstart.md)

テストを先に書き、失敗を確認してから実装する(憲法II)。ストーリーごとにコミットする。
コードを書く前に `node_modules/next/dist/docs/` を確認する。

## Phase 1: 準備

- [ ] T001 `tests/unit/{auth-validation,accounts,account-deletion,app-session}.test.ts` と `tests/e2e/{helpers,api-auth.spec}.ts` のうち、登録や再設定を通る `password123` などを、一覧に載らない強いパスワードに置き換える(確かめる内容は変えない)。全テストが通ることを確認する

## Phase 2: User Story 1 - 推測されにくく、締め出されない (P1) 🎯 MVP

**Independent Test**: 1つの接続元から10回失敗した後、別の接続元からは正しいパスワードでログインできる。

- [ ] T002 [US1] `tests/unit/rate-limit.test.ts` に `refund`(1回分を戻す、記録がなければ何もしない、0より下にしない)のテストを足して失敗を確認し、`lib/rate-limit.ts` に実装する
- [ ] T003 [US1] `tests/unit/login-limit.test.ts` を書いて失敗を確認する: 組は15分に10回、接続元は15分に50回、IDは1時間に100回。断る場合は先に数えた分を戻す。成功すると組は消え、接続元とIDは今の1回だけ戻る。ログインと再設定は別の記録。再設定の成功はログインの組とIDの記録も消す。接続元が `unknown` でも数える
- [ ] T004 [US1] `lib/login-limit.ts` を作り、`lib/rate-limit.ts` の `login` と `recovery` を置き換える
- [ ] T005 [US1] `tests/unit/accounts.test.ts` を、`verifyCredentials` が接続元を受け取る形に直して失敗を確認し(別の接続元の本人はログインできる)、`lib/accounts.ts`、`lib/auth.ts`(`authorize` の `request` から `clientKey`)、`lib/api/auth.ts`(ログインと再設定)を直す
- [ ] T006 [US1] `tests/e2e/login-limit.spec.ts` を作る: `x-forwarded-for` を変えた窓口の呼び出しで、組の制限と別の接続元の成功を確かめ、Web版の画面のログインでも接続元が伝わることを確かめる。今の制限のe2eが通ることも確認する

## Phase 3: User Story 2 - 弱いパスワードを使わせない (P2)

**Independent Test**: `12345678` で登録できない。

- [ ] T007 [US2] `tests/unit/auth-validation.test.ts` に、一覧のもの(大文字小文字を区別しない)、同じ文字の繰り返し、ログインIDと同じものを登録と再設定で断る、強いものは通る、ログインは変わらない、のテストを足して失敗を確認する
- [ ] T008 [US2] `lib/validation/common-passwords.ts`(8文字以上の数十件)を作り、`lib/validation/auth.ts` の `signupSchema` と `resetPasswordSchema` に確認を足す。文は「推測されやすいパスワードです。別のものにしてください」

## Phase 4: User Story 3 - 画面を悪用されない (P2)

**Independent Test**: 返事に指定が付き、他のページに埋め込めない。

- [ ] T009 [US3] `tests/e2e/security-headers.spec.ts` を作って失敗を確認する: 画面と窓口の返事に `X-Frame-Options: DENY`、`Content-Security-Policy: frame-ancestors 'none'`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: same-origin` が付く
- [ ] T010 [US3] `next.config.ts` の `headers()` に指定する(HSTS `max-age=63072000` は本番のみ)

## Phase 5: User Story 4 - 大量の送信で止まらない (P3)

**Independent Test**: 大きすぎる送信と、上限を超える作成が断られる。

- [ ] T011 [US4] `tests/unit/body-limit.test.ts`(100KBちょうどは通る、超えると413。長さの申告がない送信も同じ。壊れたJSONは今までどおり空)を書いて失敗を確認し、`lib/api/route.ts` の `readJson` と `lib/api/error.ts` を直す
- [ ] T012 [US4] `tests/e2e/body-limit.spec.ts`(ログインの窓口と通常の窓口に200KBを送ると413)を書いて失敗を確認し、`app/api/auth/[...nextauth]/route.ts` に長さの確認を足し、`next.config.ts` に `serverActions.bodySizeLimit: "100kb"` を指定する
- [ ] T013 [US4] `tests/unit/creation-limit.test.ts`(11個目のグループ、支出と入金の合計201件目が429。失敗した入力は数えない。利用者ごと)を書いて失敗を確認し、`lib/rate-limit.ts`、`lib/api/{groups,expenses,deposits}.ts` に実装する
- [ ] T014 [US4] `tests/e2e/creation-limit.spec.ts`(429の返事を差し込み、グループ・支出・入金の画面に `RATE_LIMIT_MESSAGE` が出る)を書いて失敗を確認し、`components/{create-group-form,expense-form,deposit-form}.tsx` を直す
- [ ] T015 [US4] `tests/unit/app-session.test.ts` に、ログインの時に期限切れの記録が消え、使える記録と他の人の使える記録は残るテストを足して失敗を確認し、`lib/app-session.ts` の `issueSession` に実装する

## Phase 6: 仕上げ

- [ ] T016 `docs/security-review.md`(S-02〜S-07の結果、本番の中継サーバーにも100KBの上限を付ける、IPv6の扱い)、`README.md`、`docs/deployment.md`、`docs/requirements/checklist.md` を直す
- [ ] T017 lint、型チェック、全テスト、ビルドを実行し、quickstart.md の手での確認を実際のサーバーで行う(試し用の利用者は後で消す)
- [ ] T018 利用者に、Web版とiPhoneでログインと記録を確認してもらう

## Dependencies

T001 → US1 → US2 → US3 → US4 → T016 → T017 → T018。US2〜US4は互いに依存しない。

## Parallel

US2、US3、US4は別のファイルが中心なので並行できる。ただし `lib/rate-limit.ts`(T002、T004、T013)と
`next.config.ts`(T010、T012)は順に直す。

## Implementation Strategy

US1だけでも、いちばん大きい弱点(S-02)が直る。続けてUS2〜US4を足す。
