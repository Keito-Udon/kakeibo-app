# Implementation Plan: アカウント削除

**Branch**: `007-account-deletion` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

利用者の行は残して個人の情報を消し、所属と、自分しかいないグループを1つのトランザクションで削除する。
あわせて、退会した人の支払いが内訳から抜けないようにし、その支出を編集できるようにする。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16、Auth.js 5、Prisma 6、bcryptjs、Zod（追加なし）
- **Storage**: PostgreSQL 17（スキーマの変更なし。`User.deletedAt` は005で追加済み）
- **Testing**: Vitest、Playwright
- **Project Type**: Webアプリ
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する（AGENTS.md）

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 依存もテーブルも増やさない。画面はServer Actionで実行し、APIは作らない |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 削除と制限の発動を記録する。個人の情報は記録しない |

設計後の再確認でも違反はない。

## Project Structure

```text
lib/account-deletion.ts            # 新規: 削除、消えるグループの一覧
lib/deleted-user.ts                # 新規: 「退会したユーザー」などの定数
lib/groups.ts, lib/invites.ts      # 削除と同時の参加・作成を防ぐ
lib/member-spending.ts             # 退会した人の支払いを1件にまとめる
lib/rate-limit.ts                  # reissue を confirm に改名し、削除と共用
app/(dashboard)/delete-account/    # 新規: page.tsx, actions.ts, フォーム
app/(dashboard)/expenses/[expenseId]/edit/page.tsx   # 支払者の候補に元の人を残す
app/api/groups/[groupId]/expenses/[expenseId]/route.ts # 支払者を変えない編集を許可
app/(auth)/login/page.tsx          # 削除できたことを表示
components/header-menu.tsx, create-group-form.tsx    # 削除画面への入口
components/member-spending.tsx     # 退会した人の行の色
tests/unit, tests/e2e
```
