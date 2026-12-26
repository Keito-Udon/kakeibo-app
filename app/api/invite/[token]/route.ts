import { acceptInviteOperation } from "@/lib/api/invites";
import { webRoute } from "@/lib/api/route";

export const POST = webRoute(acceptInviteOperation);
