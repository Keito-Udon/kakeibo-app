import { acceptInviteOperation } from "@/lib/api/invites";
import { appRoute } from "@/lib/api/route";

export const POST = appRoute(acceptInviteOperation);
