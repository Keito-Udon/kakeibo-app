import { getGroup } from "@/lib/api/groups";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getGroup);
