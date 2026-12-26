# Implementation Plan: 招待リンクの管理

**Branch**: `011-invite-links` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

招待の画面をログイン不要の場所へ移し、確認してから参加する形にする。ログインと登録は、招待の画面へ戻れる
ようにする。招待リンクの画面では今のリンクを表示し、管理者は無効化と発行し直しができる。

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
| I. シンプルさとYAGNI | 通過 | 依存もテーブルも増やさない。戻り先はURLの値で渡し、保存しない |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 発行、無効化、参加、拒否を記録する。招待の鍵は記録しない |

設計後の再確認でも違反はない。

## Project Structure

```text
lib/invites.ts                 # 招待の確認、今のリンク、発行、無効化
lib/safe-next.ts               # 新規: 戻り先の確認
app/invite/[token]/            # (dashboard) から移動。page.tsx, actions.ts
app/(auth)/login, signup       # 戻り先の引き継ぎ
components/recovery-code-login.tsx, invite-link.tsx
app/api/groups/[groupId]/invite/route.ts  # GET、POST、DELETE
app/(dashboard)/invite-link/page.tsx
tests/unit, tests/e2e          # 招待で参加する既存テストは「参加する」を押す形に直す
```
