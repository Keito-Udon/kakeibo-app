# Implementation Plan: 通信が遅い時と切れた時の確認

**Branch**: `030-network-check` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

## Summary

支出と入金の作成に、入力の画面ごとの番号(送信の番号)を付け、同じ番号の送り直しは1件にまとめる。
Web版に打ち切りの時間と、通信の失敗の表示を足す。アプリは表示の不足を直す。

## Technical Context

- **Primary Dependencies**: 追加なし
- **Storage**: 支出と入金に、空でもよい列を1つずつ追加する([data-model.md](data-model.md))
- **Testing**: Vitest(二重の防止、打ち切り)、Playwright(返事が届かない、通信なし)、iPhoneでの確認

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 後で送る仕組みは作らず、列1つと確認1つで防ぐ |
| II. テストファースト | 通過 | 二重になる状況をテストで作ってから直す |
| III. 仕様駆動 | 通過 | FR-001〜006 に対応 |
| IV. 小さな単位 | 通過 | サーバー、Web版、アプリの順にコミット |
| V. 可観測性 | 通過 | 送り直しを `expense.create.repeat`、`deposit.create.repeat` として記録する |

設計の後に見直しても、判定は同じ。

## Project Structure

```text
prisma/schema.prisma, prisma/migrations/   # 列の追加
lib/request-id.ts                          # 新規: 送信の番号を作る
lib/api/expenses.ts, lib/api/deposits.ts   # 同じ番号は1件にする
lib/fetcher.ts                             # 15秒で打ち切る
components/*-form.tsx                      # 番号を送る、通信の失敗の文
app/(dashboard)/error.tsx                  # 新規: 操作が失敗した時の画面と再試行
mobile/src/records/api.ts, mobile/app/expense.tsx, mobile/app/deposit.tsx
mobile/components/error-notice.tsx         # 古い内容の可能性を示す
```

判断の理由は [research.md](research.md)、取り決めは [contracts/api.md](contracts/api.md)。

## Complexity Tracking

逸脱なし。
