import { requireRole } from "@/lib/api/access";
import { invalidInput, rateLimited } from "@/lib/api/error";
import { readJson } from "@/lib/api/body";
import type { Reply, UserInput } from "@/lib/api/route";
import { prisma } from "@/lib/db";
import { createGroup, selectGroup } from "@/lib/groups";
import { limiters } from "@/lib/rate-limit";
import { GROUP_NAME_ERROR, groupNameSchema } from "@/lib/validation/limits";

export async function createGroupOperation({ request, userId }: UserInput<object>): Promise<Reply> {
  const body = await readJson(request);
  const name = groupNameSchema.safeParse(body.name);
  if (!name.success) throw invalidInput(GROUP_NAME_ERROR);

  if (!limiters.groupCreate.take(userId)) throw rateLimited();

  const group = await createGroup(userId, name.data, { useBudget: body.useBudget !== false });
  return { status: 201, data: { groupId: group.id } };
}

export async function selectGroupOperation({ request, userId }: UserInput<object>): Promise<Reply> {
  const { groupId } = await readJson(request);
  if (typeof groupId !== "string" || !groupId) throw invalidInput("グループを指定してください");
  await selectGroup(userId, groupId);
  return { data: { groupId } };
}

export async function listGroups({ userId }: UserInput<object>): Promise<Reply> {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    include: { group: true },
  });
  const groups = memberships.map(({ role, group: { id, name, useBudget } }) => ({
    id,
    name,
    role,
    useBudget,
  }));
  return { data: { groups } };
}

export async function getGroup({ userId, params }: UserInput<{ groupId: string }>): Promise<Reply> {
  const { groupId } = params;
  const role = await requireRole(userId, groupId);
  const group = await prisma.group.findUniqueOrThrow({
    where: { id: groupId },
    include: { _count: { select: { members: true } } },
  });
  const { id, name, useBudget } = group;
  return { data: { id, name, useBudget, role, memberCount: group._count.members } };
}
