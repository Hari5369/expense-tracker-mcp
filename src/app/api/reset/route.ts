import { NextResponse } from "next/server";
import { resetToSampleData } from "@/lib/tracker";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await resetToSampleData();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Reset POST error:", error);
    return NextResponse.json({ error: "Failed to reset data" }, { status: 500 });
  }
}
