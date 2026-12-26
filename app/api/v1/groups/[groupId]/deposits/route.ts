import { createDeposit, getDeposits } from "@/lib/api/deposits";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getDeposits);
export const POST = appRoute(createDeposit);
