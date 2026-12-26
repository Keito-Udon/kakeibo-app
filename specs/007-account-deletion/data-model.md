# Data Model: アカウント削除

スキーマの変更はない。

## 削除後の User

| 項目 | 値 |
|---|---|
| loginId | `deleted:<利用者のID>`（`:` は登録できない文字なので重ならない。元のIDは再び使える） |
| displayName | `退会したユーザー` |
| passwordHash | 空文字（どのパスワードとも一致しない） |
| recoveryCodeHash | null |
| selectedGroupId | null |
| deletedAt | 削除した日時 |
| sessionVersion | +1 |

`RefreshToken` は削除する。

## グループ

| 削除する人を除いた状態 | 処理 |
|---|---|
| メンバーがいない | 支出、入金、予算、招待リンク、所属、グループを削除 |
| メンバーがいて、管理者がいない | 参加が最も早い人（joinedAt、id の順）を ADMIN にする。所属を削除 |
| 管理者がいる | 所属を削除 |

## 残る記録

`paidById`、`createdById`、`updatedById` は変えない。招待リンクも、グループが残る場合は変えない。
