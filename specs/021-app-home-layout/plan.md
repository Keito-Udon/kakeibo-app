# Implementation Plan: アプリのカレンダー画面とメニューの見直し

**Branch**: `021-app-home-layout` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

iOSアプリのカレンダー画面だけを直す。メニューは別の画面をやめて、カレンダーに重ねて右から出す。
右上に三本線のボタン、左上に豆知識を置き、ボタンと割合の表示を小さくして、広告用の空白を作る。
サーバー、Web版、データベースは変えない。部品の追加はない。

## Technical Context

- **Language/Version**: TypeScript
- **Primary Dependencies**: Expo SDK 58、expo-router(追加なし。React Native の標準の部品だけを使う)
- **Storage**: なし。豆知識はアプリに持つ
- **Testing**: Vitest(画面の外の処理)、iPhoneでの手動確認(画面)
- **Target Platform**: iPhone(縦向き)
- **Constraints**: 追加の費用なし。コードを書く前に SDK 58 の資料と型定義を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 追加の部品はない。広告は空白だけ |
| II. テストファースト | 条件付きで通過 | 豆知識の選び方は先にテストを書く。画面は quickstart.md で確認する |
| III. 仕様駆動 | 通過 | FR-001〜007 に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 失敗は今までどおり画面に理由を出す |

設計の後に見直しても、判定は同じ。

## Project Structure

```text
mobile/
├── app/
│   ├── index.tsx             # 配置の変更、メニューの開閉
│   ├── menu.tsx              # 削除(中身は side-menu.tsx へ)
│   ├── _layout.tsx           # menu の画面を外す
│   └── recovery-code-new.tsx # 「メニューに戻る」を「カレンダーに戻る」に直す
├── components/
│   ├── side-menu.tsx         # 新規: 重ねて出すメニュー
│   ├── menu-button.tsx       # 新規: 三本線のボタン
│   ├── daily-tip.tsx         # 新規: 本日の豆知識
│   └── screen.tsx            # 画面に重ねる場所と、上の行を足す
└── src/tips.ts               # 新規: 豆知識の一覧と、日付からの選び方
tests/unit/mobile-tips.test.ts
```

画面の配置は [contracts/screens.md](contracts/screens.md)、判断の理由は [research.md](research.md)。

## Complexity Tracking

逸脱なし。
