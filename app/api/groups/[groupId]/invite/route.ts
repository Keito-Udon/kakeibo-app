import { createInvite, deleteInvite, getInvite } from "@/lib/api/invites";
import { webRoute } from "@/lib/api/route";

export const GET = webRoute(getInvite);
export const POST = webRoute(createInvite);
export const DELETE = webRoute(deleteInvite);
