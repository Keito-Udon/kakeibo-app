import { getInvitePreview } from "@/lib/api/invites";
import { appPublicRoute } from "@/lib/api/route";

export const GET = appPublicRoute(getInvitePreview);
