# Implementation Plan: セキュリティの強化

**Branch**: `020-security-hardening` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

サーバー側だけを直す。回数の制限を「接続元とIDの組」「接続元」「ID」の3段にし、弱いパスワードと大きすぎる
送信を断り、守りのための指定を返事に付け、作成の回数と古いログインの記録を抑える。
追加の部品、データベースの項目の変更、アプリの画面の変更はない。

## Technical Context

- **Language/Version**: TypeScript、Node.js 24
- **Primary Dependencies**: Next.js 16.5.3、Auth.js 5、Prisma 6、Zod 4(追加なし)
- **Storage**: PostgreSQL(項目の変更なし)。回数の記録はサーバーの記憶
- **Testing**: Vitest、Playwright
- **Target Platform**: 1台のサーバー。前段に中継サーバー(Caddy)を置く
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 追加の部品、表、外部サービスはない。今ある回数制限を広げる |
| II. テストファースト | 通過 | 各項目で先に失敗するテストを書く |
| III. 仕様駆動 | 通過 | FR-001〜007 に対応(下の表) |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 制限と拒否は記録する。IDやパスワード、接続元は記録に出さない |

設計の後に見直しても、判定は同じ。

## Project Structure

```text
lib/
├── rate-limit.ts                    # refund と、新しい制限を足す
├── login-limit.ts                   # 新規: 3段の制限をまとめて数える
├── accounts.ts                      # 接続元を受け取って数える
├── auth.ts                          # authorize の request から接続元を取る
├── app-session.ts                   # 期限切れの記録を消す
├── api/{route,error,auth}.ts        # 大きさの上限、再設定の制限
├── api/{groups,expenses,deposits}.ts # 作成の回数の上限
└── validation/
    ├── auth.ts                      # 弱いパスワードを断る
    └── common-passwords.ts          # 新規: よく使われる一覧
app/api/auth/[...nextauth]/route.ts  # 大きさの上限
next.config.ts                       # 返事の指定、操作の送信の上限
components/{create-group,expense,deposit}-form.tsx  # 作成の上限の文を出す
tests/unit/、tests/e2e/
```

## 仕様との対応

| 要件 | 直す場所 | 研究 |
|---|---|---|
| FR-001 失敗の制限 | rate-limit、login-limit、accounts、auth、api/auth | #1、#2 |
| FR-002 弱いパスワード | validation | #3 |
| FR-003 返事の指定 | next.config | #4 |
| FR-004 100KBの上限 | api/route、nextauth の route、next.config | #5 |
| FR-005 作成の上限 | api/groups、expenses、deposits | #6 |
| FR-006 古い記録 | app-session | #7 |
| FR-007 同じ日本語 | RATE_LIMIT_MESSAGE と ApiError を共用 | — |

## 注意点

- **今あるテストの直し**: テストは `password123` を広く使っている。これは断る対象なので、テストの中の
  パスワードを強いものに置き換える(約20行。確かめる内容は変えない)
- **開発用の利用者**: すでに弱いパスワードで登録した利用者は、そのままログインできる(FR-002)
- **公開時の条件**: 接続元は `x-forwarded-for` の末尾の値を使う。中継サーバーを通さずに公開すると、
  この値は偽れる。3000番を外に出さない決まり(`docs/security-review.md`)を守る

## Complexity Tracking

逸脱なし。
