# Implementation Plan: 予算を使うかどうかの選択

**Branch**: `010-optional-budget` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

グループ作成と「メンバー」の画面で、月の予算を使うかを選べるようにする。使わなかった期間を保存し、
後の月に使い直した場合は、その月を繰越0円の新しい開始月にする。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16、Prisma 6、SWR（追加なし）
- **Storage**: PostgreSQL 17（テーブル `BudgetPause` を追加。`Group.useBudget` は005で追加済み）
- **Testing**: Vitest、Playwright
- **Project Type**: Webアプリ
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する（AGENTS.md）

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 追加は1テーブルのみ。繰越は今まで通り計算で求める |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 切り替えと拒否を記録する |

設計後の再確認でも違反はない。

## Project Structure

```text
prisma/                            # BudgetPause を追加
lib/budget.ts                      # 期間を考慮した計算、予算の決定が必要かの判定
lib/groups.ts, app/api/groups/     # 作成時の選択
lib/members.ts                     # setBudgetUse（管理者のみ）
lib/deposits.ts                    # 予算を使わない場合は、入金0件でも残高を返す
lib/active-group.ts, app/(dashboard)/page.tsx, months/[yearMonth]/budget/
app/api/groups/[groupId]/months/[yearMonth]/ # useBudget、予算の保存の拒否
components/create-group-form.tsx, month-calendar.tsx, 予算の入力欄
app/(dashboard)/members/           # 設定の表示と切り替え
tests/unit, tests/e2e
```
