import { selectGroupOperation } from "@/lib/api/groups";
import { appRoute } from "@/lib/api/route";

export const PUT = appRoute(selectGroupOperation);
