import { selectGroupOperation } from "@/lib/api/groups";
import { webRoute } from "@/lib/api/route";

export const PUT = webRoute(selectGroupOperation);
