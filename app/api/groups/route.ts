import { createGroupOperation } from "@/lib/api/groups";
import { webRoute } from "@/lib/api/route";

export const POST = webRoute(createGroupOperation);
