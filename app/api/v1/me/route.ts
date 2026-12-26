import { deleteMe } from "@/lib/api/account";
import { me } from "@/lib/api/auth";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(me);
export const DELETE = appRoute(deleteMe);
