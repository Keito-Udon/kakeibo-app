import { deleteExpense, getExpense, updateExpense } from "@/lib/api/expenses";
import { appRoute } from "@/lib/api/route";

export const GET = appRoute(getExpense);
export const PATCH = appRoute(updateExpense);
export const DELETE = appRoute(deleteExpense);
