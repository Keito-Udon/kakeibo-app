import { createRecoveryCode } from "@/lib/api/account";
import { webRoute } from "@/lib/api/route";

export const POST = webRoute(createRecoveryCode);
