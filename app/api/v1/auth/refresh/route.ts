import { refresh } from "@/lib/api/auth";
import { appPublicRoute } from "@/lib/api/route";

export const POST = appPublicRoute(refresh);
