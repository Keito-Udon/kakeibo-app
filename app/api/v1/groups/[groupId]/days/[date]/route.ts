import { getDay } from "@/lib/api/expenses";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getDay);
