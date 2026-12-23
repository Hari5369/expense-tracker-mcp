import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addExpense, listExpenses } from "@/lib/tracker";
import { EXPENSE_CATEGORIES, type ExpenseCategory, PAYMENT_METHODS } from "@/lib/types";

export const dynamic = "force-dynamic";

const createExpenseSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  amount: z.coerce.number().positive("Amount must be positive"),
  category: z.enum(EXPENSE_CATEGORIES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  notes: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const month = req.nextUrl.searchParams.get("month") || undefined;
    const categoryParam = req.nextUrl.searchParams.get("category") || undefined;
    const search = req.nextUrl.searchParams.get("search") || undefined;
    const limitParam = req.nextUrl.searchParams.get("limit");

    const result = await listExpenses({
      month,
      category: categoryParam as ExpenseCategory | "all" | undefined,
      search,
      limit: limitParam ? Number(limitParam) : undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Expenses GET error:", error);
    return NextResponse.json({ error: "Failed to load expenses" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid expense input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const expense = await addExpense(parsed.data);
    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    console.error("Expenses POST error:", error);
    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 });
  }
}
