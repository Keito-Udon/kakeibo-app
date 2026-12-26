import { me } from "@/lib/api/auth";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(me);
