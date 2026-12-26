import { getMonthForApp } from "@/lib/api/months";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getMonthForApp);
