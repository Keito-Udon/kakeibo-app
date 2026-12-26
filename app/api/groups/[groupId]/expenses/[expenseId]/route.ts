import { deleteExpense, updateExpense } from "@/lib/api/expenses";
import { webRoute } from "@/lib/api/route";

export const PATCH = webRoute(updateExpense);
export const DELETE = webRoute(deleteExpense);
