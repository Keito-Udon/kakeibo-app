import { createDeposit, getDeposits } from "@/lib/api/deposits";
import { webRoute } from "@/lib/api/route";

export const GET = webRoute(getDeposits);
export const POST = webRoute(createDeposit);
