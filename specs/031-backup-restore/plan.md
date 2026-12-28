# Implementation Plan: バックアップと復元の手順

**Branch**: `031-backup-restore` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

## Summary

控えの取得、練習用の復元、利用中への復元を、3つの短いコマンドにする。手順書を書く。

## Technical Context

- **Primary Dependencies**: `tsx`(開発用に追加。TypeScriptの処理を直接実行する。無料)
- **Storage**: データの形は変えない
- **Testing**: Vitest(名前、古い控えの削除、削除のやり直し)、このPCでの実行
- **前提**: データベースはDockerの中(`db`)。控えの道具は、その中の `pg_dump` と `pg_restore` を使う

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 自動実行と別の場所への保存は作らない。削除の処理は今のものを使い回す |
| II. テストファースト | 通過 | 判断の部分を分けて、先にテストを書く |
| III. 仕様駆動 | 通過 | FR-001〜007 に対応 |
| IV. 小さな単位 | 通過 | 取得と確認、復元、手順書に分けてコミット |
| V. 可観測性 | 通過 | 何をしたかと結果を画面に表示する |

設計の後に見直しても、判定は同じ。

## Design

| コマンド | すること |
|---|---|
| `npm run db:backup` | `backups/kakeibo-日時.dump` と、件数と合計の記録を作り、30日より古い控えを消す |
| `npm run db:verify -- ファイル` | 練習用のデータベースに戻し、件数と合計を記録と比べて、消す |
| `npm run db:restore -- ファイル` | 下の「利用中への復元」 |

ファイルを省くと、一番新しい控えを使う。

### 利用中への復元

1. 確認の入力を求める。`npm run dev` は先に止める
2. 今の状態の控えを取り、控えより後に削除されたアカウントの番号を読み取る
3. 別の名前のデータベースに戻す。失敗した場合は、利用中のものを変えずに終わる
4. 名前を入れ替える。前のものは `kakeibo_previous` として残す
5. 削除されたアカウントを、もう一度削除する
6. すべてのログインと招待リンクを無効にする(控えの後に無効にしたものが、復活しないようにする)

### 構成

```text
scripts/db.ts                  # 3つのコマンド
scripts/db-files.ts            # 控えの名前、古い控えの判定(テストする)
lib/account-deletion.ts        # パスワードの確認と、削除の処理を分ける(動きは同じ)
docs/operations/backup.md      # 手順書
.gitignore                     # backups/ を足す
```

## Complexity Tracking

逸脱なし。
