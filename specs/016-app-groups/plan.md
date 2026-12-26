# Implementation Plan: アプリでのグループ作成と招待

**Branch**: `016-app-groups` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

015のアプリに、グループの作成、招待、参加、切り替えの画面を足す。サーバーは014の窓口をそのまま使い、
変えない。画面の外の処理(リンクの読み取り、窓口の呼び出し)は `mobile/src/groups/` に置き、先にテストする。

## Technical Context

- **Language/Version**: TypeScript、Node.js 24
- **Primary Dependencies**: 015と同じ(追加なし)。共有の画面は React Native の `Share` を使う
- **Storage**: 端末に新しく置くものはない
- **Testing**: Vitest(処理)、iPhoneでの手動確認(画面)
- **Target Platform**: iPhone(縦向き)
- **Constraints**: 追加の費用なし。コードを書く前に、SDK 58のExpoの資料を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 追加の部品や状態管理は入れない。画面に戻るたびに読み直す |
| II. テストファースト | 条件付きで通過 | 処理は先にテストを書く。画面は015と同じく quickstart.md で確認する |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 操作の記録はサーバーに残る。アプリでは招待リンクを出力しない |

## Project Structure

```text
mobile/
├── app/
│   ├── index.tsx        # ホーム(グループの表示と切り替え)
│   ├── group-new.tsx    # グループの作成
│   ├── group-join.tsx   # 招待リンクで参加
│   └── invite.tsx       # 招待リンクの表示と共有
└── src/groups/
    ├── api.ts           # 窓口の呼び出し、ホームの内容の組み立て
    └── invite-link.ts   # 貼り付けた文字からの読み取り
tests/unit/mobile-groups.test.ts
```
