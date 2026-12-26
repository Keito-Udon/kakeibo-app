import { appSignup } from "@/lib/api/auth";
import { appPublicRoute } from "@/lib/api/route";

export const POST = appPublicRoute(appSignup);
