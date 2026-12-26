# Implementation Plan: データベース移行とグループ利用の土台

**Branch**: `005-postgres-group-data`（未作成。現在は `main`） | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

Prisma の接続先を SQLite から PostgreSQL に切り替え、マイグレーションを作り直す（データは引き継がない）。
同時に、管理者、入金、支出の出どころ、予算の使用、削除日時、一時的な鍵の入れ物を追加する。
アプリの振る舞いの変更は、グループ作成者を管理者にすることだけ。

## Technical Context

- **Language/Version**: TypeScript 5、Node.js 24（このPC）
- **Primary Dependencies**: Next.js 16、Prisma 6.19.3、Auth.js 5（追加の依存なし）
- **Storage**: PostgreSQL 17（開発は Docker Compose）
- **Testing**: Vitest（実際のDBを使うテストあり）、Playwright
- **Target Platform**: 開発は Windows 11 + Docker Desktop。本番は Linux（範囲外）
- **Project Type**: Webアプリ（後に iOS アプリを追加）
- **Performance Goals / Scale**: 要件定義書 8.1 に従う。本機能では計測しない
- **Constraints**: 費用をかけない。現行版の画面と操作を変えない

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 注意して通過 | 後続機能用のテーブルを先に作る。最初の公開に必須の機能（要件定義書10.2）だけに限る |
| II. テストファースト | 通過 | 既定値と作成者の管理者化は、先に失敗するテストを書く |
| III. 仕様駆動 | 通過 | すべて spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | 「切り替え」と「項目の追加」を別のタスクにする |
| V. 可観測性 | 通過 | 既存のログを維持 |
| 追加の制約 | 通過 | DB は PostgreSQL（憲法 2.2.0） |

設計後の再確認でも同じ。違反はない。

## Project Structure

```text
specs/005-postgres-group-data/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
└── tasks.md（次の /speckit-tasks で作成）

docker-compose.yml        # 新規: 開発用の PostgreSQL
.env.example              # DATABASE_URL を変更
prisma/schema.prisma      # provider と項目の追加
prisma/migrations/        # 作り直し（古い3件は Git の履歴に残る）
lib/groups.ts             # グループ作成（作成者を管理者に）
app/api/groups/route.ts   # 上を呼ぶ
tests/unit/               # 既定値と管理者のテストを追加
README.md, docs/deployment.md  # 準備の手順を更新
```

`contracts/` は作らない（外部とのやり取りは変わらない）。
