"use client";

import { useState } from "react";
import { Pause, Play, Plus, Trash2, X } from "lucide-react";
import {
  BILLING_CYCLES,
  type BillingCycle,
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from "@/lib/types";
import { addDaysISO, formatCurrency, formatShortDate } from "@/lib/utils";
import type { DashboardSnapshot } from "./types-client";

interface SubscriptionsTabProps {
  data: DashboardSnapshot;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

export function SubscriptionsTab({ data, onRefresh, onToast }: SubscriptionsTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [category, setCategory] = useState<ExpenseCategory>("Software & SaaS");
  const [nextRenewalDate, setNextRenewalDate] = useState(addDaysISO(30));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const currency = data.settings.currency;
  const { subscriptionStats, subscriptions } = data;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return;

    setSaving(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          amount: num,
          cycle,
          category,
          nextRenewalDate,
          notes: notes.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setName("");
      setAmount("");
      setNotes("");
      setShowForm(false);
      await onRefresh();
      onToast(`Added subscription "${name.trim()}"`);
    } catch {
      onToast("Could not add subscription");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(id: string, current: "active" | "paused", subName: string) {
    setBusyId(id);
    const next = current === "active" ? "paused" : "active";
    try {
      const res = await fetch(`/api/subscriptions/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error("Failed");
      await onRefresh();
      onToast(`${subName} marked ${next}`);
    } catch {
      onToast("Could not update subscription");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string, subName: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/subscriptions/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
      await onRefresh();
      onToast(`Removed "${subName}"`);
    } catch {
      onToast("Could not remove subscription");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Summary Header */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Monthly Equivalent</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(subscriptionStats.monthlyTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across {subscriptionStats.activeCount} active plans</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Yearly Projection</p>
          <p className="mt-2 text-2xl font-bold text-indigo-700 tabular-nums">
            {formatCurrency(subscriptionStats.yearlyProjection, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Estimated annual recurring spend</p>
        </div>
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-slate-500">Paused Subscriptions</p>
            <p className="mt-2 text-2xl font-bold text-slate-700 tabular-nums">
              {subscriptionStats.pausedCount}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
          >
            {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showForm ? "Cancel" : "Add Subscription"}
          </button>
        </div>
      </div>

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-xs"
        >
          <h3 className="mb-4 text-sm font-semibold text-slate-900">New Recurring Subscription</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Netflix"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Amount ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="15.99"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Billing Cycle</label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value as BillingCycle)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-emerald-500"
              >
                {BILLING_CYCLES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Next Renewal</label>
              <input
                type="date"
                required
                value={nextRenewalDate}
                onChange={(e) => setNextRenewalDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
              <input
                type="text"
                placeholder="Optional note"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Subscription"}
            </button>
          </div>
        </form>
      )}

      {/* Cards Grid */}
      {subscriptions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          No subscriptions added yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => {
            const isPaused = sub.status === "paused";
            const color = CATEGORY_COLORS[sub.category] ?? "#64748b";
            return (
              <div
                key={sub.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition ${
                  isPaused ? "border-slate-200 opacity-75" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-slate-900">{sub.name}</h4>
                      <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {sub.category}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        isPaused
                          ? "bg-slate-100 text-slate-600"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {isPaused ? "Paused" : "Active"}
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between tabular-nums">
                    <div>
                      <span className="text-xl font-bold text-slate-900">
                        {formatCurrency(sub.amount, currency)}
                      </span>
                      <span className="ml-1 text-xs text-slate-500">/ {sub.cycle}</span>
                    </div>
                    {sub.cycle !== "monthly" && (
                      <span className="text-xs text-slate-400">
                        ≈ {formatCurrency(sub.monthlyCost, currency)}/mo
                      </span>
                    )}
                  </div>

                  <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    Next renewal: <strong className="text-slate-800">{formatShortDate(sub.nextRenewalDate)}</strong>
                    {!isPaused && (
                      <span className="ml-1.5 text-slate-400">
                        (
                        {sub.daysUntilRenewal < 0
                          ? `${Math.abs(sub.daysUntilRenewal)}d overdue`
                          : sub.daysUntilRenewal === 0
                          ? "today"
                          : `in ${sub.daysUntilRenewal}d`}
                        )
                      </span>
                    )}
                  </div>

                  {sub.notes && <p className="mt-2 text-xs text-slate-500">{sub.notes}</p>}
                  <p className="mt-2 font-mono text-[10px] text-slate-400">{sub.id}</p>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={busyId === sub.id}
                    onClick={() => toggleStatus(sub.id, sub.status, sub.name)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {isPaused ? "Resume" : "Pause"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === sub.id}
                    onClick={() => handleDelete(sub.id, sub.name)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
