import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteSubscription, updateSubscription } from "@/lib/tracker";
import { BILLING_CYCLES, EXPENSE_CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

const patchSubscriptionSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  amount: z.coerce.number().positive().optional(),
  cycle: z.enum(BILLING_CYCLES).optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  nextRenewalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(["active", "paused"]).optional(),
  notes: z.string().max(400).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid subscription update", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const updated = await updateSubscription(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Subscription PATCH error:", error);
    return NextResponse.json({ error: "Failed to update subscription" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteSubscription(id);
    if (!deleted) {
      return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    console.error("Subscription DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete subscription" }, { status: 500 });
  }
}
