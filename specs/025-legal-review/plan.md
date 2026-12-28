# Implementation Plan: 規約とプライバシーポリシーの見直し

**Branch**: `025-legal-review` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

## Summary

2つの文書の本文を直し、アプリとWeb版のログイン後のメニューに、運営者あてのメールを作る項目を足す。
削除の項目の名前をそろえる。データベースと窓口は変えない。部品の追加はない。

## Technical Context

- **Language/Version**: TypeScript、Node.js 24
- **Primary Dependencies**: 追加なし
- **Storage**: 変更なし
- **Testing**: Vitest、Playwright、iPhoneでの確認
- **Target Platform**: iPhone、Web
- **Constraints**: 追加の費用なし

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 受付の仕組みは作らず、メールを使う |
| II. テストファースト | 通過 | 本文の必須の項目とメニューのテストを先に書く |
| III. 仕様駆動 | 通過 | FR-001〜009 に対応 |
| IV. 小さな単位 | 通過 | ストーリーごとにコミット |
| V. 可観測性 | 通過 | 影響なし |

設計の後に見直しても、判定は同じ。

## Project Structure

```text
app/privacy/page.tsx, app/terms/page.tsx   # 本文
lib/app-info.ts                            # 更新日、問い合わせメールのリンク
components/header-menu.tsx                 # 項目を足す、削除の名前
components/create-group-form.tsx           # 同上(グループがない利用者)
app/(dashboard)/delete-account/page.tsx    # 見出しの名前
mobile/src/contact.ts                      # 新規: 宛先と件名
mobile/src/menu.ts                         # 項目を足す
mobile/components/header-menu.tsx          # 項目の動きとアイコン
tests/unit/app-branding.test.ts            # アプリとWeb版の宛先が同じ
tests/e2e/legal.spec.ts                    # 本文の項目とメニュー
```

本文の案は [contracts/texts.md](contracts/texts.md)、判断の理由は [research.md](research.md)。

## Complexity Tracking

逸脱なし。
