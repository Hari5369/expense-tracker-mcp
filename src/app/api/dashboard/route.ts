import { NextRequest, NextResponse } from "next/server";
import { getDashboardSnapshot } from "@/lib/tracker";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const month = req.nextUrl.searchParams.get("month") || undefined;
    const snapshot = await getDashboardSnapshot(month);
    return NextResponse.json(snapshot);
  } catch (error) {
    console.error("Dashboard GET error:", error);
    return NextResponse.json({ error: "Failed to load dashboard data" }, { status: 500 });
  }
}
