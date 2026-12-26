import { createExpense } from "@/lib/api/expenses";
import { webRoute } from "@/lib/api/route";

export const POST = webRoute(createExpense);
