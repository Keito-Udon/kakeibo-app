import { createInviteForApp, deleteInviteForApp, getInviteForApp } from "@/lib/api/invites";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getInviteForApp);
export const POST = appRoute(createInviteForApp);
export const DELETE = appRoute(deleteInviteForApp);
