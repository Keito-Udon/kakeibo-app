# Implementation Plan: 規約とポリシー、公開前の手直し

**Branch**: `013-policy-and-limits` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

`/privacy` と `/terms` を追加して、登録画面とメニューから開けるようにする。グループ名と金額の上限を
サーバーで確認し、理由を画面に表示する。タブの名前と言語を直す。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16、Zod（追加なし）
- **Storage**: PostgreSQL 17（変更なし）
- **Testing**: Vitest、Playwright
- **Project Type**: Webアプリ
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する（AGENTS.md）

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 文書は固定の画面にする。管理の仕組みは作らない |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 表示と入力の確認だけで、新しい記録はない |

設計後の再確認でも違反はない。

## Project Structure

```text
lib/app-info.ts                    # 新規: アプリ名、運営者、問い合わせ先、文書の更新日
lib/validation/limits.ts           # 新規: グループ名と金額の上限
app/privacy/, app/terms/           # 新規
components/legal-page.tsx          # 新規
app/(auth)/signup/, components/header-menu.tsx, create-group-form.tsx
app/api/groups/route.ts, 支出と予算の検証と画面
app/layout.tsx                     # タブの名前、言語
tests/unit, tests/e2e
```
