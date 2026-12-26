# Implementation Plan: 多人数の表示

**Branch**: `012-many-members` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

カレンダーの支払額を上位5件にして、残りの件数と合計を表示する。全員の一覧の画面を追加する。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24
- **Primary Dependencies**: Next.js 16、SWR（追加なし）
- **Storage**: PostgreSQL 17（変更なし）
- **Testing**: Vitest、Playwright
- **Project Type**: Webアプリ
- **Constraints**: 追加の費用なし。コードを書く前に `node_modules/next/dist/docs/` を確認する（AGENTS.md）

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | APIもテーブルも増やさず、月の取得の結果を画面で分ける |
| II. テストファースト | 通過 | 各ストーリーのテストを先に書く |
| III. 仕様駆動 | 通過 | spec.md の FR に対応。003のFR-006の変更は仕様に明記する |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 表示だけの変更で、新しい記録はない |

設計後の再確認でも違反はない。

## Project Structure

```text
lib/member-summary.ts              # 新規: 上位と残りに分ける
components/member-spending.tsx     # 上位5件と「ほか」
components/member-spending-list.tsx # 新規: 全員の一覧
app/(dashboard)/months/[yearMonth]/members/page.tsx  # 新規
tests/unit, tests/e2e
```
