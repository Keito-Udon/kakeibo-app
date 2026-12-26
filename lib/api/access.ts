import { notMember } from "@/lib/api/error";
import { getRole } from "@/lib/groups";

// 所属していなければ断る（014 FR-011）。役割を返す
export async function requireRole(userId: string, groupId: string) {
  const role = await getRole(userId, groupId);
  if (!role) throw notMember();
  return role;
}
