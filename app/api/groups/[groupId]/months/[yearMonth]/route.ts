import { getMonth } from "@/lib/api/months";
import { webRoute } from "@/lib/api/route";

export const GET = webRoute(getMonth);
