import { deleteDeposit, updateDeposit } from "@/lib/api/deposits";
import { appRoute } from "@/lib/api/route";

export const PATCH = appRoute(updateDeposit);
export const DELETE = appRoute(deleteDeposit);
