import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeMcpTool } from "@/lib/mcp-tools";
import { MCP_TOOL_CATALOG } from "@/lib/mcp-catalog";

export const dynamic = "force-dynamic";

const testRequestSchema = z.object({
  tool: z.string().min(1),
  args: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = testRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const exists = MCP_TOOL_CATALOG.some((t) => t.name === parsed.data.tool);
    if (!exists) {
      return NextResponse.json({ error: `Unknown tool: ${parsed.data.tool}` }, { status: 404 });
    }

    const result = await executeMcpTool(parsed.data.tool, parsed.data.args ?? {});
    return NextResponse.json({ ok: true, tool: parsed.data.tool, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool execution failed";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
