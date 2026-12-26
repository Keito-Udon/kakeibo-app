# Implementation Plan: ログインIDと復旧コード

**Branch**: `006-login-id-recovery` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

`User.email` を `loginId` に置き換え、復旧コードによる再設定と作り直し、回数制限を追加する。
パスワードを再設定したら、`sessionVersion` を使ってそれ以前のログインを無効にする。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16、Auth.js 5（Credentials、JWT）、Prisma 6、bcryptjs、Zod（追加の依存なし）
- **Storage**: PostgreSQL 17
- **Testing**: Vitest、Playwright
- **Project Type**: Webアプリ
- **Constraints**: 追加の費用なし。サーバーは1台。コードを書く前に `node_modules/next/dist/docs/` を確認する（AGENTS.md）

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 回数制限はメモリ上に持ち、依存もテーブルも増やさない |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 登録、再設定、制限の発動を記録する。秘密の値は記録しない |

設計後の再確認でも違反はない。

## Project Structure

```text
prisma/                         # email → loginId、sessionVersion
lib/validation/auth.ts          # 入力の条件とエラー文
lib/recovery-code.ts            # 新規: 生成、整形、照合値
lib/rate-limit.ts               # 新規: 回数制限
lib/accounts.ts                 # 新規: 登録、再設定、作り直し
lib/auth.ts                     # loginId、回数制限、sessionVersion の確認
app/(auth)/signup, login        # 画面の変更
app/(auth)/reset-password/      # 新規
app/(dashboard)/recovery-code/  # 新規
app/api/auth/signup, reset-password, app/api/me/recovery-code
components/recovery-code-panel.tsx, header-menu.tsx
tests/unit, tests/e2e
```
