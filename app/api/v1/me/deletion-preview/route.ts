import { getDeletionPreview } from "@/lib/api/account";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getDeletionPreview);
