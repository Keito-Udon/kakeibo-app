# Data Model: 変更点

現行は [`prisma/schema.prisma`](../../prisma/schema.prisma)。ここには追加と変更だけを書く。

## 追加する列

| モデル | 列 | 型・既定値 | 要件 |
|---|---|---|---|
| GroupMember | role | `GroupRole`（ADMIN, MEMBER）、既定 MEMBER | FR-010, FR-012 |
| Group | useBudget | Boolean、既定 true | FR-013 |
| ExpenseRecord | fundSource | `FundSource`（WALLET, PERSONAL）、既定 WALLET | FR-015 |
| User | deletedAt | DateTime?、既定なし | FR-016 |

## 追加するモデル

**Deposit**（FR-014）: id, groupId, amount（Int）, paidById, depositedOn（"YYYY-MM-DD"）,
memo（既定 ""）, createdById, updatedById?, createdAt, updatedAt。
索引は `(groupId, depositedOn)`。

**RefreshToken**（FR-018）: id, userId, tokenHash（重複不可）, expiresAt, revokedAt?, createdAt。

**PasswordResetToken**（FR-018）: id, userId, tokenHash（重複不可）, expiresAt, usedAt?, createdAt。

一時的な鍵は、ユーザーの行が消えるときに一緒に消す。

## 入力の条件
入金の金額の条件（1以上の整数）などの入力チェックは、入金の機能で追加する。
InviteToken は変更しない（期限なし）。
