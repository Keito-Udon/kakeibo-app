import { createExpense } from "@/lib/api/expenses";
import { appRoute } from "@/lib/api/route";

export const POST = appRoute(createExpense);
