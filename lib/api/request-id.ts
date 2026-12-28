import { Prisma } from "@prisma/client";
import { z } from "zod";

import { REQUEST_ID_PATTERN } from "@/lib/request-id";

const schema = z.string().regex(REQUEST_ID_PATTERN).optional();

// 作成の要求から送信の番号を読む。形が違えば success が false
export const parseRequestId = (body: unknown) =>
  schema.safeParse((body as { requestId?: unknown } | null)?.requestId);

// 同時に届いた同じ番号の、後のほうの失敗
export const isDuplicate = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
