import { NextRequest, NextResponse } from "next/server";

import { readText } from "@/lib/api/body";
import { ApiError } from "@/lib/api/error";
import { handlers } from "@/lib/auth";

export const { GET } = handlers;

// Auth.js は本文を自分で読むので、先に大きさを確かめながら読んで渡し直す（020 FR-004）
export async function POST(request: NextRequest) {
  let body: string;
  try {
    body = await readText(request);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return handlers.POST(
    new NextRequest(request.url, { method: "POST", headers: request.headers, body }),
  );
}
