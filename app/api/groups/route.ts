import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { createGroup } from "@/lib/groups";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const group = await createGroup(session.user.id, name, { useBudget: body.useBudget !== false });

  return NextResponse.json({ groupId: group.id }, { status: 201 });
}
