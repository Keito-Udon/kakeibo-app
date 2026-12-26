import { z } from "zod";

import { countChars } from "@/lib/text";

// 入力の上限（013 FR-010〜012）。サーバーの検証と画面の文で同じ値を使う
export const GROUP_NAME_MAX_CHARS = 10;
export const AMOUNT_MAX = 50_000_000;

export const GROUP_NAME_ERROR = `グループ名は1〜${GROUP_NAME_MAX_CHARS}文字にしてください`;
export const AMOUNT_RANGE_TEXT = `1円以上${AMOUNT_MAX.toLocaleString("ja-JP")}円以下`;

// 前後の空白を除いた、見た目の文字数で数える
export const groupNameSchema = z
  .string()
  .trim()
  .min(1)
  .refine((name) => countChars(name) <= GROUP_NAME_MAX_CHARS);
