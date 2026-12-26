import { getDay } from "@/lib/api/expenses";
import { webRoute } from "@/lib/api/route";

export const GET = webRoute(getDay);
