import { getGroup } from "@/lib/api/groups";
import { updateGroup } from "@/lib/api/members";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getGroup);
export const PATCH = appRoute(updateGroup);
