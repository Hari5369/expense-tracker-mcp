import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteExpense, updateExpense } from "@/lib/tracker";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "@/lib/types";

export const dynamic = "force-dynamic";

const patchExpenseSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  amount: z.coerce.number().positive().optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  notes: z.string().max(400).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid expense update", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const updated = await updateExpense(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Expense PATCH error:", error);
    return NextResponse.json({ error: "Failed to update expense" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteExpense(id);
    if (!deleted) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    console.error("Expense DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete expense" }, { status: 500 });
  }
}
