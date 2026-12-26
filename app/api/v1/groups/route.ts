import { createGroupOperation, listGroups } from "@/lib/api/groups";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(listGroups);
export const POST = appRoute(createGroupOperation);
