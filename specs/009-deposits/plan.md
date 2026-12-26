# Implementation Plan: 入金の記録と財布の残高

**Branch**: `009-deposits` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

入金の一覧・追加・編集の画面とAPIを追加し、残高をカレンダーと一覧に表示する。
支出の入力に、お金の出どころを足す。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16、Auth.js 5、Prisma 6、Zod、SWR（追加なし）
- **Storage**: PostgreSQL 17（`Deposit` と `ExpenseRecord.fundSource` は005で追加済み。変更なし）
- **Testing**: Vitest、Playwright
- **Project Type**: Webアプリ
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する（AGENTS.md）

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 依存もテーブルも増やさない。残高は保存せず計算する |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 入金の追加・編集・削除と拒否を記録する。メモは記録しない |

設計後の再確認でも違反はない。

## Project Structure

```text
lib/deposits.ts                    # 新規: 一覧、残高
lib/validation/deposit.ts          # 新規: 入力の条件
lib/validation/expense.ts          # fundSource を追加
lib/permissions.ts                 # canModifyExpense を canModifyRecord に改名して共用
app/api/groups/[groupId]/deposits/route.ts, [depositId]/route.ts  # 新規
app/api/groups/[groupId]/months/[yearMonth]/route.ts              # balance
app/api/groups/[groupId]/expenses/                                # fundSource
app/(dashboard)/deposits/          # 新規: 一覧、new、[depositId]/edit
components/deposit-list.tsx, deposit-form.tsx                     # 新規
components/expense-form.tsx, day-expense-list.tsx, month-calendar.tsx, header-menu.tsx
tests/unit, tests/e2e
```
