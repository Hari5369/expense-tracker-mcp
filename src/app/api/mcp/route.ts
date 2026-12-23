import { timingSafeEqual } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { NextResponse } from "next/server";
import { MCP_TOOL_CATALOG } from "@/lib/mcp-catalog";
import { executeMcpTool, toolSchemas } from "@/lib/mcp-tools";
import { getRuntimeInfo } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isAuthorized(req: Request): boolean {
  const expectedKey = process.env.MCP_API_KEY?.trim();
  if (!expectedKey) return true; // Open when MCP_API_KEY is unset (e.g., local dev)

  const authHeader = req.headers.get("authorization") ?? "";
  const apiKeyHeader = req.headers.get("x-api-key") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : apiKeyHeader.trim();

  if (!token) return false;

  const expectedBuf = Buffer.from(expectedKey);
  const actualBuf = Buffer.from(token);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

function createExpenseTrackerMcpServer(): McpServer {
  const server = new McpServer({
    name: "expense-tracker-mcp",
    version: "1.0.0",
  });

  const makeHandler = (toolName: string) => async (args: Record<string, unknown>) => {
    try {
      const result = await executeMcpTool(toolName, args);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: err instanceof Error ? err.message : "Tool execution failed",
          },
        ],
      };
    }
  };

  const desc = (name: string) =>
    MCP_TOOL_CATALOG.find((t) => t.name === name)?.description ?? name;

  server.tool("add_expense", desc("add_expense"), toolSchemas.add_expense, makeHandler("add_expense"));
  server.tool("list_expenses", desc("list_expenses"), toolSchemas.list_expenses, makeHandler("list_expenses"));
  server.tool("delete_expense", desc("delete_expense"), toolSchemas.delete_expense, makeHandler("delete_expense"));
  server.tool("get_monthly_summary", desc("get_monthly_summary"), toolSchemas.get_monthly_summary, makeHandler("get_monthly_summary"));
  server.tool("check_budget_status", desc("check_budget_status"), toolSchemas.check_budget_status, makeHandler("check_budget_status"));
  server.tool("set_budget", desc("set_budget"), toolSchemas.set_budget, makeHandler("set_budget"));
  server.tool("list_subscriptions", desc("list_subscriptions"), toolSchemas.list_subscriptions, makeHandler("list_subscriptions"));
  server.tool("add_subscription", desc("add_subscription"), toolSchemas.add_subscription, makeHandler("add_subscription"));
  server.tool("manage_subscription", desc("manage_subscription"), toolSchemas.manage_subscription, makeHandler("manage_subscription"));
  server.tool("get_upcoming_renewals", desc("get_upcoming_renewals"), toolSchemas.get_upcoming_renewals, makeHandler("get_upcoming_renewals"));

  return server;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, mcp-session-id",
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
  const accept = req.headers.get("accept") ?? "";
  // Friendly status JSON when visited directly in a browser
  if (!accept.includes("text/event-stream")) {
    const runtimeInfo = getRuntimeInfo();
    return NextResponse.json(
      {
        name: "expense-tracker-mcp",
        version: "1.0.0",
        status: "ok",
        transport: "streamable-http (stateless)",
        tools: MCP_TOOL_CATALOG.map((t) => t.name),
        storageMode: runtimeInfo.storageMode,
        authRequired: runtimeInfo.authEnabled,
        hint: "Send MCP JSON-RPC requests via POST /api/mcp with Accept: application/json, text/event-stream",
      },
      { headers: CORS_HEADERS }
    );
  }

  if (!isAuthorized(req)) {
    return NextResponse.json(
      { error: "Unauthorized. Provide Authorization: Bearer <MCP_API_KEY>." },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  const server = createExpenseTrackerMcpServer();
  await server.connect(transport);
  return withCors(await transport.handleRequest(req));
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { error: "Unauthorized. Provide Authorization: Bearer <MCP_API_KEY>." },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  try {
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    const server = createExpenseTrackerMcpServer();
    await server.connect(transport);
    const response = await transport.handleRequest(req);
    return withCors(response);
  } catch (error) {
    console.error("MCP POST error:", error);
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal MCP server error" },
        id: null,
      },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function DELETE() {
  return NextResponse.json(
    { ok: true, message: "Stateless MCP server: no session to delete." },
    { status: 200, headers: CORS_HEADERS }
  );
}
