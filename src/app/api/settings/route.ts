import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { updateSettings } from "@/lib/tracker";
import { EXPENSE_CATEGORIES, SUPPORTED_CURRENCIES } from "@/lib/types";

export const dynamic = "force-dynamic";

const currencyCodes = SUPPORTED_CURRENCIES.map((c) => c.code) as [string, ...string[]];

const settingsSchema = z.object({
  currency: z.enum(currencyCodes as [typeof SUPPORTED_CURRENCIES[number]["code"], ...typeof SUPPORTED_CURRENCIES[number]["code"][]]).optional(),
  monthlyBudget: z.coerce.number().min(0).optional(),
  categoryBudgets: z
    .record(z.enum(EXPENSE_CATEGORIES), z.coerce.number().min(0))
    .optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const updated = await updateSettings(parsed.data);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Settings PATCH error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
