import { passwordReset } from "@/lib/api/auth";
import { webPublicRoute } from "@/lib/api/route";

export const POST = webPublicRoute(passwordReset);
