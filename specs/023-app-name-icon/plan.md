# Implementation Plan: アプリの名前とアイコン

**Branch**: `023-app-name-icon` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

仮の名前「共有家計簿」を「さいふの輪」に差し替え、見本のアイコンをA案に置き換える。
データベース、サーバーの窓口、内部で使う名前(`kakeibo`)は変えない。

## Technical Context

- **Language/Version**: TypeScript、Node.js 24
- **Primary Dependencies**: `expo-splash-screen` を足す(`npx expo install`。起動の画面の指定に使う)
- **Storage**: 変更なし
- **Testing**: Vitest、Playwright、画像の確認
- **Target Platform**: iPhone、Web
- **Constraints**: 追加の費用なし。コードを書く前に、Next.js の同梱の資料と SDK 58 の資料を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 差し替えだけ。部品の追加は起動の画面の指定の1つ |
| II. テストファースト | 通過 | 名前とアイコンのテストを先に直し、失敗を確認する |
| III. 仕様駆動 | 通過 | FR-001〜004 に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 影響なし |

設計の後に見直しても、判定は同じ。

## Project Structure

```text
lib/app-info.ts                  # APP_NAME と規約の更新日
app/(auth)/login/login-form.tsx  # 名前として使っている文
app/icon.png, app/apple-icon.png # 新規(app/favicon.ico は削除)
public/*.svg                     # 使っていない見本の絵は削除
mobile/app.json                  # name、起動の画面
mobile/app/index.tsx             # グループがない時の見出し
mobile/assets/{icon,splash-icon}.png
specs/023-app-name-icon/assets/icon-source.mjs  # アイコンの元データ
tests/unit/app-branding.test.ts  # 新規
tests/e2e/legal.spec.ts          # タブの名前
```

判断の理由は [research.md](research.md)。

## Complexity Tracking

逸脱なし。
