import { webSignup } from "@/lib/api/auth";
import { webPublicRoute } from "@/lib/api/route";

export const POST = webPublicRoute(webSignup);
