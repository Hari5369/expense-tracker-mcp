"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  Repeat,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { CATEGORY_COLORS } from "@/lib/types";
import { formatCurrency, formatMonthLabel, formatShortDate } from "@/lib/utils";
import type { DashboardSnapshot, TabKey } from "./types-client";

interface OverviewTabProps {
  data: DashboardSnapshot;
  onNavigate: (tab: TabKey) => void;
  onOpenAdd: () => void;
}

export function OverviewTab({ data, onNavigate, onOpenAdd }: OverviewTabProps) {
  const { summary, upcomingRenewals, subscriptionStats, expenses } = data;
  const currency = summary.currency;
  const pct = Math.min(summary.percentBudgetUsed, 100);
  const recentFive = expenses.filter((e) => e.date.startsWith(data.month)).slice(0, 6);

  const progressColor =
    summary.percentBudgetUsed > 100
      ? "bg-rose-500"
      : summary.percentBudgetUsed >= 80
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Spent in {formatMonthLabel(data.month)}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(summary.totalExpenses, currency)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {summary.expenseCount} expense{summary.expenseCount === 1 ? "" : "s"} recorded
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Budget Remaining</span>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                summary.isOverBudget
                  ? "bg-rose-50 text-rose-600"
                  : "bg-sky-50 text-sky-600"
              }`}
            >
              {summary.isOverBudget ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <Wallet className="h-4 w-4" />
              )}
            </div>
          </div>
          <div
            className={`mt-3 text-2xl font-bold tracking-tight tabular-nums ${
              summary.isOverBudget ? "text-rose-600" : "text-slate-900"
            }`}
          >
            {summary.isOverBudget ? "-" : ""}
            {formatCurrency(Math.abs(summary.remainingBudget), currency)}
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.percentBudgetUsed}% of {formatCurrency(summary.monthlyBudget, currency)} budget
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Subscriptions</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Repeat className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(subscriptionStats.monthlyTotal, currency)}
            <span className="text-sm font-normal text-slate-400">/mo</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {subscriptionStats.activeCount} active · {formatCurrency(subscriptionStats.yearlyProjection, currency)}/yr
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Run Rate</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(summary.combinedMonthlyRunRate, currency)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Expenses + normalized subscriptions
          </p>
        </div>
      </div>

      {/* Budget Progress Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Monthly Budget Pace</h3>
            <p className="text-xs text-slate-500">
              Tracking expenses against your {formatCurrency(summary.monthlyBudget, currency)} monthly limit
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("budgets")}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            Adjust budget <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <span>{formatCurrency(summary.totalExpenses, currency)} spent</span>
          <span
            className={
              summary.isOverBudget
                ? "font-medium text-rose-600"
                : summary.percentBudgetUsed >= 80
                ? "font-medium text-amber-600"
                : "text-emerald-700"
            }
          >
            {summary.percentBudgetUsed}% used
          </span>
          <span>{formatCurrency(summary.monthlyBudget, currency)} limit</span>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Category Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Spending by Category</h3>
              <p className="text-xs text-slate-500">Share of expenses for {formatMonthLabel(data.month)}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("expenses")}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              View all
            </button>
          </div>

          {summary.categoryBreakdown.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">No expenses for this month yet</p>
              <p className="mt-1 text-xs text-slate-500">Add one manually or ask Claude via MCP.</p>
              <button
                type="button"
                onClick={onOpenAdd}
                className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                + Add Expense
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {summary.categoryBreakdown.map((item) => {
                const color = CATEGORY_COLORS[item.category] ?? "#64748b";
                const over = item.budget !== null && item.spent > item.budget;
                return (
                  <div key={item.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-medium text-slate-800">{item.category}</span>
                        {over && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-600">
                            Over limit
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(item.spent, currency)}
                        </span>
                        <span className="text-slate-400">
                          {item.budget !== null
                            ? `/ ${formatCurrency(item.budget, currency)}`
                            : `${item.percentageOfTotal}%`}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(
                            item.budget ? (item.spent / item.budget) * 100 : item.percentageOfTotal,
                            100
                          )}%`,
                          backgroundColor: over ? "#e11d48" : color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Renewals */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">Upcoming Renewals</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("subscriptions")}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Manage
            </button>
          </div>

          {upcomingRenewals.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
              No active renewals in the next 30 days.
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingRenewals.slice(0, 5).map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{sub.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatShortDate(sub.nextRenewalDate)} · {sub.cycle}
                    </p>
                  </div>
                  <div className="ml-3 text-right tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatCurrency(sub.amount, currency)}
                    </p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        sub.daysUntilRenewal <= 7
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200/70 text-slate-600"
                      }`}
                    >
                      {sub.daysUntilRenewal === 0
                        ? "Due today"
                        : `In ${sub.daysUntilRenewal}d`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Expenses */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Recent Expenses</h3>
            <p className="text-xs text-slate-500">Latest entries for {formatMonthLabel(data.month)}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("expenses")}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            View all expenses →
          </button>
        </div>

        {recentFive.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            No recent expenses found for this month.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Title</th>
                  <th className="px-5 py-2.5">Category</th>
                  <th className="px-5 py-2.5">Date</th>
                  <th className="px-5 py-2.5">Method</th>
                  <th className="px-5 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentFive.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-900">{exp.title}</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: CATEGORY_COLORS[exp.category] }}
                        />
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatShortDate(exp.date)}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">{exp.paymentMethod}</td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(exp.amount, currency)}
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
