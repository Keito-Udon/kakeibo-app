# Implementation Plan: アプリでのメンバー管理とアカウント削除

**Branch**: `018-app-management` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

アプリのメニューから、メンバーの管理とアカウントの操作の画面を足す。サーバーは014の窓口をそのまま使い、
変えない。画面の外の処理は `mobile/src/account/` に置き、先にテストする。

## Technical Context

- **Language/Version**: TypeScript、Node.js 24
- **Primary Dependencies**: 015と同じ(追加なし)
- **Storage**: 端末に新しく置くものはない。削除の後は、端末の鍵を消す
- **Testing**: Vitest(処理)、iPhoneでの手動確認(画面)
- **Target Platform**: iPhone(縦向き)
- **Constraints**: 追加の費用なし。コードを書く前に、SDK 58のExpoの資料を確認する

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 追加の部品は入れない |
| II. テストファースト | 条件付きで通過 | 処理は先にテストを書く。画面は quickstart.md で確認する |
| III. 仕様駆動 | 通過 | spec.md の FR に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 操作の記録はサーバーに残る。アプリではパスワードやコードを出力しない |

## Project Structure

```text
mobile/
├── app/
│   ├── members.tsx           # メンバーの一覧、退出、管理、予算の切り替え
│   ├── recovery-code-new.tsx # 復旧コードの作り直し
│   └── delete-account.tsx    # アカウントの削除
├── src/account/api.ts        # 窓口の呼び出し
└── src/auth/session.ts       # 削除の後の状態を足す
tests/unit/mobile-account.test.ts
```

全員の支払額の画面は `members/[yearMonth].tsx` にあり、`members.tsx` と名前が近いので、
`spending/[yearMonth].tsx` に移す。
