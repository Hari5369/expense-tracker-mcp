"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Database,
  Play,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wrench,
} from "lucide-react";
import { MCP_TOOL_CATALOG } from "@/lib/mcp-catalog";
import type { DashboardSnapshot } from "./types-client";

interface McpTabProps {
  data: DashboardSnapshot;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

export function McpTab({ data, onRefresh, onToast }: McpTabProps) {
  const [origin, setOrigin] = useState("https://your-app.vercel.app");
  const [selectedTool, setSelectedTool] = useState(MCP_TOOL_CATALOG[0].name);
  const [argsText, setArgsText] = useState(
    JSON.stringify(MCP_TOOL_CATALOG[0].sampleArgs, null, 2)
  );
  const [running, setRunning] = useState(false);
  const [resultText, setResultText] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const mcpUrl = `${origin}/api/mcp`;
  const toolMeta =
    MCP_TOOL_CATALOG.find((t) => t.name === selectedTool) ?? MCP_TOOL_CATALOG[0];

  const claudeDesktopConfig = JSON.stringify(
    {
      mcpServers: {
        "expense-tracker": {
          command: "npx",
          args: [
            "-y",
            "mcp-remote",
            mcpUrl,
            ...(data.runtime.authEnabled
              ? ["--header", "Authorization:Bearer YOUR_MCP_API_KEY"]
              : []),
          ],
        },
      },
    },
    null,
    2
  );

  const curlSmokeTest = `curl -X POST ${mcpUrl} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\${
    data.runtime.authEnabled ? '\n  -H "Authorization: Bearer YOUR_MCP_API_KEY" \\' : ""
  }
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;

  function handleSelectTool(name: string) {
    setSelectedTool(name);
    const meta = MCP_TOOL_CATALOG.find((t) => t.name === name);
    setArgsText(JSON.stringify(meta?.sampleArgs ?? {}, null, 2));
    setResultText(null);
  }

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast("Copied to clipboard");
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onToast("Copy failed");
    }
  }

  async function runTool() {
    setRunning(true);
    setResultText(null);
    try {
      let parsedArgs: Record<string, unknown> = {};
      if (argsText.trim()) {
        parsedArgs = JSON.parse(argsText);
      }
      const res = await fetch("/api/mcp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: selectedTool, args: parsedArgs }),
      });
      const json = await res.json();
      setResultText(JSON.stringify(json, null, 2));
      if (res.ok) {
        await onRefresh();
        onToast(`Executed ${selectedTool}`);
      }
    } catch (err) {
      setResultText(
        JSON.stringify(
          { error: err instanceof Error ? err.message : "Invalid JSON or request failed" },
          null,
          2
        )
      );
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              data.runtime.storageMode === "redis"
                ? "bg-emerald-50 text-emerald-600"
                : data.runtime.storageMode === "local-file"
                ? "bg-sky-50 text-sky-600"
                : "bg-amber-50 text-amber-600"
            }`}
          >
            <Database className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">
              Storage:{" "}
              {data.runtime.storageMode === "redis"
                ? "Upstash Redis (Persistent)"
                : data.runtime.storageMode === "local-file"
                ? "Local JSON File (Dev)"
                : "In-Memory Fallback (Temporary)"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {data.runtime.storageMode === "redis"
                ? "Your expenses and subscriptions persist across Vercel serverless cold starts."
                : "Add UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN on Vercel for permanent cloud storage."}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              data.runtime.authEnabled
                ? "bg-emerald-50 text-emerald-600"
                : "bg-amber-50 text-amber-600"
            }`}
          >
            {data.runtime.authEnabled ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <ShieldAlert className="h-4 w-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">
              MCP Auth: {data.runtime.authEnabled ? "Protected (Bearer / x-api-key)" : "Open (No API Key Set)"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {data.runtime.authEnabled
                ? "Requests to /api/mcp must include Authorization: Bearer <MCP_API_KEY>."
                : "Convenient for local testing. Set MCP_API_KEY in Vercel env vars before sharing publicly."}
            </p>
          </div>
        </div>
      </div>

      {/* Endpoint & Claude Config */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Terminal className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900">Connect Claude to Your MCP Server</h3>
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-xs font-medium text-slate-600">
            Remote Streamable HTTP Endpoint URL
          </label>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800">
              {mcpUrl}
            </code>
            <button
              type="button"
              onClick={() => copy("url", mcpUrl)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {copiedKey === "url" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              Copy
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            In <strong>Claude.ai</strong> → Settings → Connectors → Add custom connector, paste this URL.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">
                Claude Desktop (<code>claude_desktop_config.json</code>)
              </span>
              <button
                type="button"
                onClick={() => copy("desktop", claudeDesktopConfig)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                {copiedKey === "desktop" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                Copy JSON
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 p-3.5 text-[11px] leading-relaxed text-slate-100">
              {claudeDesktopConfig}
            </pre>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Quick cURL Test</span>
              <button
                type="button"
                onClick={() => copy("curl", curlSmokeTest)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                {copiedKey === "curl" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                Copy cURL
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 p-3.5 text-[11px] leading-relaxed text-slate-100">
              {curlSmokeTest}
            </pre>
          </div>
        </div>
      </div>

      {/* Interactive Tool Sandbox */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-2">
          <div className="mb-3 flex items-center gap-2 px-1">
            <Wrench className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Available MCP Tools ({MCP_TOOL_CATALOG.length})
            </h3>
          </div>
          <div className="space-y-1.5">
            {MCP_TOOL_CATALOG.map((tool) => {
              const active = tool.name === selectedTool;
              return (
                <button
                  key={tool.name}
                  type="button"
                  onClick={() => handleSelectTool(tool.name)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                    active
                      ? "border-indigo-200 bg-indigo-50/70"
                      : "border-transparent hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <code
                      className={`text-xs font-semibold ${
                        active ? "text-indigo-700" : "text-slate-800"
                      }`}
                    >
                      {tool.name}
                    </code>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium capitalize text-slate-500">
                      {tool.category}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{tool.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <code className="text-sm font-bold text-indigo-700">{toolMeta.name}</code>
              <p className="mt-0.5 text-xs text-slate-500">{toolMeta.description}</p>
            </div>
            <button
              type="button"
              onClick={runTool}
              disabled={running}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? "Running..." : "Run Tool"}
            </button>
          </div>

          {/* Parameter table */}
          <div className="mb-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Parameters
            </p>
            <div className="space-y-1.5">
              {toolMeta.params.map((p) => (
                <div key={p.name} className="flex flex-wrap items-baseline gap-2 text-xs">
                  <code className="font-semibold text-slate-800">{p.name}</code>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] text-slate-600">
                    {p.type}
                  </span>
                  {p.required && (
                    <span className="text-[10px] font-medium text-rose-600">required</span>
                  )}
                  <span className="text-slate-500">{p.description}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Test Arguments (JSON)
            </label>
            <textarea
              rows={6}
              value={argsText}
              onChange={(e) => setArgsText(e.target.value)}
              spellCheck={false}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {resultText && (
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-slate-600">Response</p>
              <pre className="max-h-72 overflow-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-relaxed text-emerald-300">
                {resultText}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
