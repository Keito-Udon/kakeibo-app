# Implementation Plan: アプリのメニューをWeb版の見た目にする

**Branch**: `026-app-menu-web-style` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

右から重なるメニューを、「…」のボタンの下に開く一覧に置き換える。グループの切り替えは新しい画面にする。
サーバーとWeb版は変えない。

## Technical Context

- **Language/Version**: TypeScript、Expo SDK 58
- **Primary Dependencies**: `lucide-react-native` と `react-native-svg`(追加。どちらも無料)
- **Storage**: 変更なし
- **Testing**: Vitest(項目の並びと名前)、型の確認、書き出し、iPhoneでの確認
- **Target Platform**: iPhone(Expo Go)

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | Web版と同じアイコンを使うための2つの部品だけを足す |
| II. テストファースト | 通過 | 項目の並びと名前のテストを先に書く |
| III. 仕様駆動 | 通過 | FR-001〜007 に対応 |
| IV. 小さな単位 | 通過 | 一覧の置き換えと、切り替えの画面に分けてコミット |
| V. 可観測性 | 通過 | 影響なし |

設計の後に見直しても、判定は同じ。

## Project Structure

```text
mobile/src/menu.ts                # 新規: 項目の並び、名前、移り先
mobile/components/side-menu.tsx   # 削除
mobile/components/header-menu.tsx # 新規: ボタンの下に開く一覧
mobile/components/menu-button.tsx # 「…」にする
mobile/app/groups.tsx             # 新規: グループを選ぶ画面
mobile/app/_layout.tsx            # 画面を足す
mobile/app/index.tsx              # 使う部品を替える
tests/unit/app-menu.test.ts       # 新規
```

項目の内容は [contracts/menu.md](contracts/menu.md)、判断の理由は [research.md](research.md)。

## Complexity Tracking

逸脱なし。
