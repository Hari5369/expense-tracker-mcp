"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Cpu,
  LayoutDashboard,
  PieChart,
  Plus,
  Receipt,
  Repeat,
  Wallet,
} from "lucide-react";
import { formatMonthLabel } from "@/lib/utils";
import { BudgetsTab } from "./BudgetsTab";
import { ExpensesTab } from "./ExpensesTab";
import { McpTab } from "./McpTab";
import { OverviewTab } from "./OverviewTab";
import { QuickAddModal } from "./QuickAddModal";
import { SubscriptionsTab } from "./SubscriptionsTab";
import type { DashboardSnapshot, TabKey } from "./types-client";

const NAV_TABS: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "expenses", label: "Expenses", icon: Receipt },
  { key: "subscriptions", label: "Subscriptions", icon: Repeat },
  { key: "budgets", label: "Budgets", icon: PieChart },
  { key: "mcp", label: "MCP & Claude", icon: Cpu },
];

export function DashboardApp({ initialData }: { initialData: DashboardSnapshot }) {
  const [data, setData] = useState<DashboardSnapshot>(initialData);
  const [selectedMonth, setSelectedMonth] = useState(initialData.month);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const refresh = useCallback(
    async (monthOverride?: string) => {
      const m = monthOverride ?? selectedMonth;
      setLoading(true);
      try {
        const res = await fetch(`/api/dashboard?month=${encodeURIComponent(m)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to refresh");
        const next = (await res.json()) as DashboardSnapshot;
        setData(next);
      } catch {
        showToast("Could not refresh dashboard data");
      } finally {
        setLoading(false);
      }
    },
    [selectedMonth, showToast]
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickAddOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleMonthChange(nextMonth: string) {
    setSelectedMonth(nextMonth);
    await refresh(nextMonth);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">LedgerMCP</h1>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                  MCP Ready
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Personal expense &amp; subscription tracker
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={selectedMonth}
              onChange={(e) => handleMonthChange(e.target.value)}
              aria-label="Select month"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
            >
              {data.availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Expense
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? "border-emerald-600 text-emerald-700"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {data.runtime.warning && activeTab === "overview" && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
            <span>{data.runtime.warning}</span>
            <button
              type="button"
              onClick={() => setActiveTab("mcp")}
              className="font-semibold underline hover:text-amber-900"
            >
              Setup guide
            </button>
          </div>
        )}

        <div className={loading ? "opacity-75 transition-opacity" : ""}>
          {activeTab === "overview" && (
            <OverviewTab
              data={data}
              onNavigate={setActiveTab}
              onOpenAdd={() => setQuickAddOpen(true)}
            />
          )}
          {activeTab === "expenses" && (
            <ExpensesTab
              data={data}
              onRefresh={() => refresh()}
              onOpenAdd={() => setQuickAddOpen(true)}
              onToast={showToast}
            />
          )}
          {activeTab === "subscriptions" && (
            <SubscriptionsTab
              data={data}
              onRefresh={() => refresh()}
              onToast={showToast}
            />
          )}
          {activeTab === "budgets" && (
            <BudgetsTab
              data={data}
              onRefresh={() => refresh()}
              onToast={showToast}
            />
          )}
          {activeTab === "mcp" && (
            <McpTab
              data={data}
              onRefresh={() => refresh()}
              onToast={showToast}
            />
          )}
        </div>
      </main>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onCreated={async () => {
          await refresh();
          showToast("Expense logged");
        }}
        currency={data.settings.currency}
      />

      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
