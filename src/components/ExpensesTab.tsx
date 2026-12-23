"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from "@/lib/types";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type { DashboardSnapshot } from "./types-client";

interface ExpensesTabProps {
  data: DashboardSnapshot;
  onRefresh: () => Promise<void>;
  onOpenAdd: () => void;
  onToast: (message: string) => void;
}

export function ExpensesTab({ data, onRefresh, onOpenAdd, onToast }: ExpensesTabProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">("all");
  const [monthScope, setMonthScope] = useState<"selected" | "all">("selected");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const currency = data.settings.currency;

  const filtered = useMemo(() => {
    return data.expenses.filter((exp) => {
      if (monthScope === "selected" && !exp.date.startsWith(data.month)) return false;
      if (categoryFilter !== "all" && exp.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !exp.title.toLowerCase().includes(q) &&
          !(exp.notes ?? "").toLowerCase().includes(q) &&
          !exp.category.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [data.expenses, data.month, monthScope, categoryFilter, search]);

  const filteredTotal = filtered.reduce((sum, e) => sum + e.amount, 0);

  async function handleDelete(id: string, title: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/expenses/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      await onRefresh();
      onToast(`Deleted "${title}"`);
    } catch {
      onToast("Could not delete expense");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search expenses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | "all")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="all">All categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={monthScope}
            onChange={(e) => setMonthScope(e.target.value as "selected" | "all")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="selected">Selected month ({data.month})</option>
            <option value="all">All months</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Add Expense
        </button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filtered.length}</strong> expense
            {filtered.length === 1 ? "" : "s"}
          </span>
          <span className="tabular-nums">
            Total:{" "}
            <strong className="text-slate-900">{formatCurrency(filteredTotal, currency)}</strong>
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-slate-500">
            No matching expenses found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Expense</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((exp) => (
                  <tr key={exp.id} className="group hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{exp.title}</div>
                      {exp.notes && (
                        <div className="mt-0.5 text-xs text-slate-500">{exp.notes}</div>
                      )}
                      <div className="mt-0.5 font-mono text-[10px] text-slate-400">{exp.id}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: CATEGORY_COLORS[exp.category] }}
                        />
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {formatShortDate(exp.date)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{exp.paymentMethod}</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={deletingId === exp.id}
                        onClick={() => handleDelete(exp.id, exp.title)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        title="Delete expense"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
