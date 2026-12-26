import { getMembers } from "@/lib/api/members";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getMembers);
