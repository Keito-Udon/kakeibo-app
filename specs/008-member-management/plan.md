# Implementation Plan: メンバーの管理

**Branch**: `008-member-management` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

メンバーの画面を作り、退出、役割の変更、除外を追加する。支出の編集と削除を本人と管理者に限り、
グループを50人までにする。抜けた人の支払いは、内訳でニックネームに「（退出）」を付けて表示する。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16、Auth.js 5、Prisma 6、SWR（追加なし）
- **Storage**: PostgreSQL 17（スキーマの変更なし）
- **Testing**: Vitest、Playwright
- **Project Type**: Webアプリ
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する（AGENTS.md）

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 依存もテーブルも増やさない。画面はServer Actionで実行する |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 退出、除外、役割の変更、拒否を記録する |

設計後の再確認でも違反はない。

## Project Structure

```text
lib/members.ts                     # 新規: 一覧、退出、役割の変更、除外
lib/group-data.ts                  # 新規: グループのデータ削除（account-deletion と共用）
lib/permissions.ts                 # 新規: 支出を変えられるかの判定
lib/invites.ts                     # 人数の上限、固定してから招待を読み直す
lib/member-spending.ts             # 抜けた人の行
lib/expenses.ts                    # 一覧に canModify を足す
lib/fetcher.ts                     # 取得が403なら "/" へ移る
app/(dashboard)/members/           # 新規: page.tsx, actions.ts, 一覧の部品
app/api/groups/[groupId]/expenses/[expenseId]/route.ts  # 権限の確認
app/api/groups/[groupId]/days/[date]/route.ts           # canModify
app/(dashboard)/expenses/[expenseId]/edit/page.tsx      # 権限がなければ戻す
app/(dashboard)/invite/[token]/page.tsx, app/api/invite/[token]/route.ts  # 満員の表示
components/day-expense-list.tsx, header-menu.tsx
tests/unit, tests/e2e              # 他人の支出を編集する既存テストは、決まりの変更に合わせて直す
```
