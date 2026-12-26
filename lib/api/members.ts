import { requireRole } from "@/lib/api/access";
import { forbidden, invalidInput } from "@/lib/api/error";
import { readJson, type Reply, type UserInput } from "@/lib/api/route";
import { leaveGroup, listMembers, removeMember, setBudgetUse, setRole } from "@/lib/members";

type GroupParams = { groupId: string };
type MemberParams = { groupId: string; userId: string };

const ADMIN_ONLY = "この操作は管理者だけができます";

async function requireAdmin(userId: string, groupId: string) {
  if ((await requireRole(userId, groupId)) !== "ADMIN") throw forbidden(ADMIN_ONLY);
}

export async function getMembers({ userId, params }: UserInput<GroupParams>): Promise<Reply> {
  await requireRole(userId, params.groupId);
  return { data: { members: await listMembers(params.groupId) } };
}

export async function updateRole(input: UserInput<MemberParams>): Promise<Reply> {
  const { groupId, userId: targetId } = input.params;
  await requireAdmin(input.userId, groupId);
  const { role } = await readJson(input.request);
  if (role !== "ADMIN" && role !== "MEMBER") throw invalidInput("役割を指定してください");
  await setRole(input.userId, groupId, targetId, role);
  return { status: 204 };
}

// 自分を指定した場合は退出、他の人は除外（008）
export async function deleteMember(input: UserInput<MemberParams>): Promise<Reply> {
  const { groupId, userId: targetId } = input.params;
  if (targetId === input.userId) {
    await requireRole(input.userId, groupId);
    const confirmDelete = new URL(input.request.url).searchParams.get("confirmDelete") === "true";
    await leaveGroup(input.userId, groupId, { confirmDelete });
  } else {
    await requireAdmin(input.userId, groupId);
    await removeMember(input.userId, groupId, targetId);
  }
  return { status: 204 };
}

// 月の予算を使うかの切り替え（010）
export async function updateGroup(input: UserInput<GroupParams>): Promise<Reply> {
  const { groupId } = input.params;
  await requireAdmin(input.userId, groupId);
  const { useBudget } = await readJson(input.request);
  if (typeof useBudget !== "boolean") throw invalidInput("予算を使うかを指定してください");
  await setBudgetUse(input.userId, groupId, useBudget);
  return { data: { useBudget } };
}
