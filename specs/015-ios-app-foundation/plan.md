# Implementation Plan: iOSアプリの土台とログイン

**Branch**: `015-ios-app-foundation` | **Date**: 2026-12-26 | **Spec**: [spec.md](spec.md)

## Summary

`mobile/` にExpoのアプリを作る。画面の外の処理(通信、鍵の保管、取り直し)は画面の部品を使わない
TypeScriptにして、今あるVitestで先にテストする。画面はiPhoneのExpo Goで確認する。サーバーは変えない。

## Technical Context

- **Language/Version**: TypeScript、Node.js 24
- **Primary Dependencies**: Expo SDK 58、expo-router、expo-secure-store、expo-file-system、expo-clipboard
- **Storage**: iPhoneのキーチェーン(鍵)。サーバーの変更はなし
- **Testing**: Vitest(処理)、iPhoneでの手動確認(画面)
- **Target Platform**: iPhone(縦向き)
- **Project Type**: モバイルアプリ + 既存のAPI
- **Constraints**: 追加の費用なし。コードを書く前に、SDK 58のExpoの資料を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 状態管理やUIの追加の部品群は入れない |
| II. テストファースト | 条件付きで通過 | 処理は先にテストを書く。画面は自動テストを入れず、quickstart.md の手順で確認する(下記) |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 操作の記録はサーバー(014)に残る。アプリでは鍵やパスワードを出力しない |

**画面の自動テストを入れない理由**: 画面は入力と表示だけで、判断は処理の側にある。端末の自動操作の
仕組みは、用意の手間が大きい。画面が増える016で、必要かを見直す。

## Project Structure

```text
mobile/
├── app/                  # 画面(expo-router)
├── components/           # 入力欄、ボタンなど
├── src/
│   ├── api/client.ts     # 通信、鍵の取り直し
│   ├── api/url.ts        # 接続先の決定
│   ├── auth/session.ts   # ログインの状態、鍵の保管
│   └── auth/storage.ts   # キーチェーンと入れ直しの検出
├── app.json
└── package.json          # ルートとは別に管理する
tests/unit/mobile-*.test.ts
```

ルートの型チェックとlintの対象から `mobile/` を外し、`mobile/` 側で型チェックする。
