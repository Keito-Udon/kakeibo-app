# Implementation Plan: 管理者の操作を分かりやすくする

**Branch**: `027-admin-role-controls` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

## Summary

サーバーで、自分を一般にする操作を断る。アプリとWeb版のメンバーの画面から自分の「一般に戻す」をなくし、
自分1人の場合は案内を出す。

## Technical Context

- **Primary Dependencies**: 追加なし
- **Storage**: 変更なし
- **Testing**: Vitest、Playwright、iPhoneでの確認

## Constitution Check

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. シンプルさとYAGNI | 通過 | 条件を1つ足し、届かなくなる確認を消す |
| II. テストファースト | 通過 | 今のテストを新しい決まりに直してから実装する |
| III. 仕様駆動 | 通過 | FR-001〜005 に対応 |
| IV. 小さな単位 | 通過 | サーバー、画面の順にコミット |
| V. 可観測性 | 通過 | 役割の変更の記録は今のまま |

設計の後に見直しても、判定は同じ。

## Design

- **サーバー**(`lib/members.ts` の `setRole`): 管理者の確認の後、対象が自分で「一般」への変更なら、
  「自分は一般にできません。他の管理者に依頼してください」と断る。Web版とアプリの両方がこの処理を使う。
  操作する人は固定した状態で管理者と確認されるので、相手を一般にしても管理者は1人残る。
  そのため「管理者が1人以上必要です」の確認は届かなくなるので消す。
- **Web版**(`app/(dashboard)/members/member-list.tsx`): 自分には「一般に戻す」を出さない。自分1人の管理者には案内を出す。
- **アプリ**(`mobile/app/members.tsx`): 同じ。出す操作の判定は `mobile/src/account/roles.ts` に分けてテストする。

## Tests

| ファイル | 内容 |
|---|---|
| `tests/unit/members.test.ts` | 自分を一般にできない(管理者が複数でも)。他の管理者は一般にできる |
| `tests/unit/mobile-roles.test.ts`(新規) | 役割と本人かどうかで、出す操作が決まる |
| `tests/e2e/members.spec.ts` | 自分の「一般に戻す」がない。1人の時の案内。引き継ぎの手順を直す |

## Complexity Tracking

逸脱なし。データの形と外部との取り決めは変わらないため、research.md、data-model.md、contracts は作らない。
