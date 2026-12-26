import { z } from "zod";

import { memoSchema, spentOnSchema } from "@/lib/validation/expense";

export const DEPOSIT_MAX_AMOUNT = 100_000_000; // 009 FR-002

export const depositInputSchema = z.object({
  amount: z.number().int().positive().max(DEPOSIT_MAX_AMOUNT),
  paidById: z.string().min(1),
  depositedOn: spentOnSchema,
  memo: memoSchema.default(""),
});

// 編集: 送られた項目だけを検証する。memo を省略したら変更しない
export const depositUpdateSchema = depositInputSchema.extend({ memo: memoSchema }).partial();
