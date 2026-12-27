# Implementation Plan: アプリのテーマ色の変更

**Branch**: `022-app-theme-color` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

アプリの緑の色を、6色から選べるようにする。選んだ色は端末のファイルに保存し、起動の時に読む。
画面は、固定の `colors.primary` をやめて、今の色を受け取って描く。サーバーとWeb版は変えない。
部品の追加はない。

## Technical Context

- **Language/Version**: TypeScript
- **Primary Dependencies**: Expo SDK 58(追加なし。保存は今ある `expo-file-system`)
- **Storage**: 端末のファイル1つ(色の名前だけ)
- **Testing**: Vitest(色の一覧と、保存と読み込み)、iPhoneでの手動確認(画面)
- **Target Platform**: iPhone(縦向き)
- **Constraints**: 追加の費用なし。コードを書く前に SDK 58 の資料と型定義を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 変えるのは強調の色1つだけ。暗い画面や自由な色指定は作らない |
| II. テストファースト | 条件付きで通過 | 色の一覧と保存は先にテストを書く。画面は quickstart.md で確認する |
| III. 仕様駆動 | 通過 | FR-001〜006 に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 保存に失敗しても色は変わり、理由を開発中の記録に出す |

設計の後に見直しても、判定は同じ。

## Project Structure

```text
mobile/
├── src/theme/
│   ├── themes.ts        # 新規: 6色の一覧
│   └── store.ts         # 新規: 今の色、変更、保存と読み込み(React Nativeを読み込まない)
├── components/
│   ├── theme.ts         # primary を外し、useAccent() を足す
│   ├── side-menu.tsx    # 色の選択を足す
│   └── (緑を使う各部品)
└── app/                 # 緑を使う各画面
tests/unit/mobile-theme.test.ts
```

判断の理由は [research.md](research.md)、画面は [contracts/screens.md](contracts/screens.md)。

## Complexity Tracking

逸脱なし。
