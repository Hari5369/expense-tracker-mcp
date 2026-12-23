"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import {
  CATEGORY_COLORS,
  type CurrencyCode,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  SUPPORTED_CURRENCIES,
} from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import type { DashboardSnapshot } from "./types-client";

interface BudgetsTabProps {
  data: DashboardSnapshot;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

export function BudgetsTab({ data, onRefresh, onToast }: BudgetsTabProps) {
  const [currency, setCurrency] = useState<CurrencyCode>(data.settings.currency);
  const [monthlyBudget, setMonthlyBudget] = useState(String(data.settings.monthlyBudget));
  const [catValues, setCatValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setCurrency(data.settings.currency);
    setMonthlyBudget(String(data.settings.monthlyBudget));
    const map: Record<string, string> = {};
    for (const cat of EXPENSE_CATEGORIES) {
      const val = data.settings.categoryBudgets[cat];
      map[cat] = val !== undefined ? String(val) : "";
    }
    setCatValues(map);
  }, [data.settings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const categoryBudgets: Partial<Record<ExpenseCategory, number>> = {};
      for (const cat of EXPENSE_CATEGORIES) {
        const raw = catValues[cat]?.trim();
        if (raw === "") continue;
        const num = Number(raw);
        if (Number.isFinite(num) && num >= 0) {
          categoryBudgets[cat] = num;
        }
      }

      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currency,
          monthlyBudget: Math.max(0, Number(monthlyBudget) || 0),
          categoryBudgets,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      await onRefresh();
      onToast("Budgets and currency saved");
    } catch {
      onToast("Could not save budget settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!window.confirm("Reset all expenses, subscriptions, and budgets to sample demo data?")) {
      return;
    }
    setResetting(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      await onRefresh();
      onToast("Sample data restored");
    } catch {
      onToast("Could not reset data");
    } finally {
      setResetting(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* General settings */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">General Settings</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Used across the dashboard and returned by Claude MCP tools.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Display Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Overall Monthly Budget ({currency})
            </label>
            <input
              type="number"
              min="0"
              step="10"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Category budgets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-5">
          <h3 className="text-sm font-semibold text-slate-900">Per-Category Monthly Limits</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Leave blank or 0 for categories you don&apos;t want to track strictly.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXPENSE_CATEGORIES.map((cat) => {
            const spent =
              data.summary.categoryBreakdown.find((c) => c.category === cat)?.spent ?? 0;
            const limitNum = Number(catValues[cat]) || 0;
            const pct = limitNum > 0 ? Math.min((spent / limitNum) * 100, 100) : 0;
            const over = limitNum > 0 && spent > limitNum;

            return (
              <div key={cat} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-800">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                    />
                    {cat}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Spent {formatCurrency(spent, data.settings.currency)}
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="5"
                  placeholder="No limit"
                  value={catValues[cat] ?? ""}
                  onChange={(e) =>
                    setCatValues((prev) => ({ ...prev, [cat]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm tabular-nums outline-none focus:border-emerald-500"
                />
                {limitNum > 0 && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full ${over ? "bg-rose-500" : "bg-emerald-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={resetting}
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          {resetting ? "Resetting..." : "Reset to Sample Data"}
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Budget Settings"}
        </button>
      </div>
    </form>
  );
}
