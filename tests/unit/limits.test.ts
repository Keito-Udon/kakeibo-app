import { describe, expect, it } from "vitest";

import { expenseInputSchema, monthlyBudgetInputSchema } from "@/lib/validation/expense";
import { AMOUNT_MAX, groupNameSchema } from "@/lib/validation/limits";

// 013 FR-010〜012
describe("グループ名の上限", () => {
  it("10文字まで受け付け、11文字は断る", () => {
    expect(groupNameSchema.safeParse("あ".repeat(10)).success).toBe(true);
    expect(groupNameSchema.safeParse("あ".repeat(11)).success).toBe(false);
  });

  it("前後の空白を除いて数え、空は断る", () => {
    expect(groupNameSchema.parse(`  ${"あ".repeat(10)}　`)).toBe("あ".repeat(10));
    expect(groupNameSchema.safeParse("  ").success).toBe(false);
  });

  it("絵文字は1文字と数える", () => {
    expect(groupNameSchema.safeParse("👨‍👩‍👧".repeat(10)).success).toBe(true);
    expect(groupNameSchema.safeParse("👨‍👩‍👧".repeat(11)).success).toBe(false);
  });
});

describe("金額の上限", () => {
  const expense = {
    title: "家賃",
    paidById: "user",
    paymentMethod: "CASH",
    spentOn: "2026-12-26",
  };

  it("上限は5000万円", () => {
    expect(AMOUNT_MAX).toBe(50_000_000);
  });

  it("支出は5000万円まで受け付け、超える金額は断る", () => {
    expect(expenseInputSchema.safeParse({ ...expense, amount: 50_000_000 }).success).toBe(true);
    expect(expenseInputSchema.safeParse({ ...expense, amount: 50_000_001 }).success).toBe(false);
  });

  it("予算は5000万円まで受け付け、超える金額は断る", () => {
    expect(monthlyBudgetInputSchema.safeParse({ amount: 50_000_000 }).success).toBe(true);
    expect(monthlyBudgetInputSchema.safeParse({ amount: 50_000_001 }).success).toBe(false);
  });
});
