import { deleteDeposit, updateDeposit } from "@/lib/api/deposits";
import { webRoute } from "@/lib/api/route";

export const PATCH = webRoute(updateDeposit);
export const DELETE = webRoute(deleteDeposit);
