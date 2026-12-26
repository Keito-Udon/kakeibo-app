# Implementation Plan: アプリ向けのAPIと認証

**Branch**: `014-app-api-auth` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

`/api/v1` を追加する。ログインは、DBで照合するランダムな鍵(15分のアクセス用、30日の更新用)にする。
今のAPIの中にある権限と入力の確認は `lib/api/` に移し、Web版とアプリ版の両方が同じ処理を呼ぶ。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16(Route Handlers)、Prisma 6.19.3、Zod(追加なし)
- **Storage**: PostgreSQL 17(表を1つ追加、1つに列を追加)
- **Testing**: Vitest(鍵の発行と失効)、Playwright の request(APIの通しの確認)
- **Project Type**: Webアプリ + アプリ向けAPI
- **Performance Goals**: 通常の操作は1秒以内
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する(AGENTS.md)

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 署名付きの鍵や追加の依存を使わない。端末の一覧などは作らない |
| II. テストファースト | 通過 | ストーリーごとに、APIのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | 処理の移動と機能の追加を分けてコミットする |
| V. 可観測性 | 通過 | ログイン、更新、ログアウト、失効を記録する。鍵は記録しない |

設計後の再確認でも違反はない。

## Project Structure

```text
prisma/                          # AppSession を追加、RefreshToken に列を追加
lib/app-session.ts               # 新規: 鍵の発行、照合、更新、失効
lib/accounts.ts                  # ログインの確認を lib/auth.ts から移し、両方で使う
lib/api/error.ts                 # 新規: ApiError(状態、符号、文)
lib/api/route.ts                 # 新規: Web用(Cookie)とアプリ用(鍵)の受け付け
lib/api/{groups,members,invites,months,expenses,deposits,account}.ts  # 操作の本体
app/api/...                      # 今のWeb用。lib/api を呼ぶだけにする
app/api/v1/...                   # 新規
tests/unit, tests/e2e/api-*.spec.ts
```

## 進め方

1. P1: 表の追加、鍵の仕組み、認証のAPI
2. P2: 今のAPIの処理を `lib/api/` に移し(既存のテストで変わらないことを確認)、記録のAPIを出す
3. P3: 管理とアカウントのAPI
