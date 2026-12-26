import { deleteMember, updateRole } from "@/lib/api/members";
import { appRoute } from "@/lib/api/route";

export const PATCH = appRoute(updateRole);
export const DELETE = appRoute(deleteMember);
