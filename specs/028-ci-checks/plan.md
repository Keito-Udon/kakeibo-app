# Implementation Plan: プッシュ時の自動確認(CI)

**Branch**: `028-ci-checks` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

## Summary

GitHub Actionsの設定ファイルを1つ足し、Web版とアプリの確認を2つの仕事に分けて動かす。
時々失敗する単体テストを直す。

## Technical Context

- **環境**: GitHubの標準の実行環境(`ubuntu-latest`)、Node.js 24、PostgreSQL 17
- **使う部品**: `actions/checkout@v7`、`actions/setup-node@v7`(GitHubの公式のもの)
- **費用**: なし([research.md](research.md))

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 設定ファイル1つ。結果の保存や通知の仕組みは足さない |
| II. テストファースト | 通過 | 今あるテストを自動で動かす |
| III. 仕様駆動 | 通過 | FR-001〜007 に対応 |
| IV. 小さな単位 | 通過 | テストの修正、設定、READMEに分けてコミット |
| V. 可観測性 | 通過 | 失敗した確認とテストの名前が記録に出る |

設計の後に見直しても、判定は同じ。

## Design

`.github/workflows/ci.yml`(プッシュとプルリクエストで動く。権限はコードの読み取りだけ。上限15分)

| 仕事 | 順番 |
|---|---|
| Web版 | 部品を入れる → データベースの表を作る → lint → ビルド → 型 → 単体テスト → ブラウザのテスト |
| アプリ | `mobile/` の部品を入れる → 型 |

- 値はその場で使い捨てにする。`AUTH_SECRET` は実行のたびに作り、データベースのパスワードは開発用と同じ固定の値
  (外から接続できない一時的なもの)。GitHubに秘密の値を登録しない。
- `playwright.config.ts`: CIの時だけ、ビルドしたサーバー(`npm run start`)を使う。手元の動きは変えない。
- `tests/unit/group-data-schema.test.ts`: ログインの記録と更新用の鍵を、1回の操作で作る。片付けの対象になる
  「鍵のない記録」ができないようにする。

## 確認のしかた

設定が正しいかは、GitHubで実際に動かさないと分からない。実装の後、`main` に統合する前に、
**作業中のブランチをGitHubにプッシュする**(公開される)。失敗した場合は直して、もう一度プッシュする。

## Complexity Tracking

逸脱なし。データの形と外部との取り決めは変わらないため、data-model.md と contracts は作らない。
