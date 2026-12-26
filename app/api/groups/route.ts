import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { createGroup } from "@/lib/groups";
import { GROUP_NAME_ERROR, groupNameSchema } from "@/lib/validation/limits";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const name = groupNameSchema.safeParse(body.name);

  if (!name.success) {
    return NextResponse.json({ error: GROUP_NAME_ERROR }, { status: 400 });
  }

  const group = await createGroup(session.user.id, name.data, { useBudget: body.useBudget !== false });

  return NextResponse.json({ groupId: group.id }, { status: 201 });
}
