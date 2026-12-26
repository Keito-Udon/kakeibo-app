import { createRecoveryCode } from "@/lib/api/account";
import { appRoute } from "@/lib/api/route";

export const POST = appRoute(createRecoveryCode);
