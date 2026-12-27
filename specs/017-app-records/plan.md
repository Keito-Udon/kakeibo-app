# Implementation Plan: アプリでの毎日の記録

**Branch**: `017-app-records` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

アプリの最初の画面をカレンダーにして、支出、予算、入金の画面を足す。サーバーは014の窓口をそのまま使い、
変えない。画面の外の処理(日付、金額の表示、窓口の呼び出し)は `mobile/src/records/` に置き、先にテストする。

## Technical Context

- **Language/Version**: TypeScript、Node.js 24
- **Primary Dependencies**: 015と同じ(追加なし)
- **Storage**: 端末に新しく置くものはない
- **Testing**: Vitest(処理)、iPhoneでの手動確認(画面)
- **Target Platform**: iPhone(縦向き)
- **Performance Goals**: 開いてから3秒以内に表示。他の人の変更は10秒以内
- **Constraints**: 追加の費用なし。コードを書く前に、SDK 58のExpoの資料を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 日付選びはカレンダーの部品を使い回し、追加の部品群は入れない |
| II. テストファースト | 条件付きで通過 | 処理は先にテストを書く。画面は quickstart.md で確認する |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 操作の記録はサーバーに残る。アプリでは入力値を出力しない |

## Project Structure

```text
mobile/
├── app/
│   ├── index.tsx                 # カレンダー
│   ├── menu.tsx                  # 今のホームの内容
│   ├── day/[date].tsx            # 日の支出の一覧
│   ├── expense.tsx               # 支出の追加、表示、編集
│   ├── budget/[yearMonth].tsx    # 予算の決定と変更
│   ├── deposits.tsx              # 入金の一覧と残高
│   ├── deposit.tsx               # 入金の追加、編集
│   └── members/[yearMonth].tsx   # 全員の支払額
├── components/month-grid.tsx     # カレンダー。日付選びにも使う
└── src/records/
    ├── dates.ts                  # 日本時間の今日、月の移動、マス目
    ├── format.ts                 # 金額と日付の表示
    └── api.ts                    # 窓口の呼び出し
tests/unit/mobile-records*.test.ts
```
