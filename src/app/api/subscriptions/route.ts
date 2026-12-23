import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addSubscription, listSubscriptions } from "@/lib/tracker";
import { BILLING_CYCLES, EXPENSE_CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

const createSubscriptionSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  amount: z.coerce.number().positive("Amount must be positive"),
  cycle: z.enum(BILLING_CYCLES),
  category: z.enum(EXPENSE_CATEGORIES),
  nextRenewalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  status: z.enum(["active", "paused"]).optional(),
  notes: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const statusParam = req.nextUrl.searchParams.get("status") || "all";
    const status =
      statusParam === "active" || statusParam === "paused" ? statusParam : "all";
    const result = await listSubscriptions(status);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Subscriptions GET error:", error);
    return NextResponse.json({ error: "Failed to load subscriptions" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid subscription input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const subscription = await addSubscription(parsed.data);
    return NextResponse.json(subscription, { status: 201 });
  } catch (error) {
    console.error("Subscriptions POST error:", error);
    return NextResponse.json({ error: "Failed to create subscription" }, { status: 500 });
  }
}
