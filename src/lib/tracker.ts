import { getRuntimeInfo, readTrackerData, writeTrackerData } from "./storage";
import {
  type BillingCycle,
  type BudgetSettings,
  type CurrencyCode,
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type PaymentMethod,
  type Subscription,
} from "./types";
import {
  createSeedData,
  daysUntil,
  generateId,
  getCurrentMonthISO,
  getTodayISO,
  monthlyEquivalent,
  roundMoney,
} from "./utils";

export interface ExpenseFilters {
  month?: string; // YYYY-MM
  category?: ExpenseCategory | "all";
  search?: string;
  limit?: number;
}

export interface AddExpenseInput {
  title: string;
  amount: number;
  category: ExpenseCategory;
  date?: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
}

export interface AddSubscriptionInput {
  name: string;
  amount: number;
  cycle: BillingCycle;
  category: ExpenseCategory;
  nextRenewalDate: string;
  status?: "active" | "paused";
  notes?: string;
}

export async function listExpenses(filters: ExpenseFilters = {}) {
  const data = await readTrackerData();
  let items = [...data.expenses];

  if (filters.month && filters.month !== "all") {
    items = items.filter((e) => e.date.startsWith(filters.month!));
  }
  if (filters.category && filters.category !== "all") {
    items = items.filter((e) => e.category === filters.category);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.notes ?? "").toLowerCase().includes(q)
    );
  }

  items.sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));

  if (filters.limit && filters.limit > 0) {
    items = items.slice(0, filters.limit);
  }

  return {
    expenses: items,
    total: roundMoney(items.reduce((sum, e) => sum + e.amount, 0)),
    currency: data.settings.currency,
  };
}

export async function addExpense(input: AddExpenseInput): Promise<Expense> {
  const data = await readTrackerData();
  const expense: Expense = {
    id: generateId("exp"),
    title: input.title.trim(),
    amount: roundMoney(input.amount),
    category: input.category,
    date: input.date || getTodayISO(),
    paymentMethod: input.paymentMethod || "Card",
    notes: input.notes?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  data.expenses.unshift(expense);
  await writeTrackerData(data);
  return expense;
}

export async function updateExpense(id: string, patch: Partial<AddExpenseInput>): Promise<Expense | null> {
  const data = await readTrackerData();
  const idx = data.expenses.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const current = data.expenses[idx];
  const updated: Expense = {
    ...current,
    ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
    ...(patch.amount !== undefined ? { amount: roundMoney(patch.amount) } : {}),
    ...(patch.category !== undefined ? { category: patch.category } : {}),
    ...(patch.date !== undefined ? { date: patch.date } : {}),
    ...(patch.paymentMethod !== undefined ? { paymentMethod: patch.paymentMethod } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes.trim() || undefined } : {}),
  };

  data.expenses[idx] = updated;
  await writeTrackerData(data);
  return updated;
}

export async function deleteExpense(id: string): Promise<Expense | null> {
  const data = await readTrackerData();
  const idx = data.expenses.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  const [removed] = data.expenses.splice(idx, 1);
  await writeTrackerData(data);
  return removed;
}

export async function listSubscriptions(status: "active" | "paused" | "all" = "all") {
  const data = await readTrackerData();
  let items = [...data.subscriptions];
  if (status !== "all") {
    items = items.filter((s) => s.status === status);
  }
  items.sort((a, b) => a.nextRenewalDate.localeCompare(b.nextRenewalDate));

  const activeItems = data.subscriptions.filter((s) => s.status === "active");
  const monthlyTotal = roundMoney(
    activeItems.reduce((sum, s) => sum + monthlyEquivalent(s.amount, s.cycle), 0)
  );

  return {
    subscriptions: items.map((s) => ({
      ...s,
      monthlyCost: monthlyEquivalent(s.amount, s.cycle),
      daysUntilRenewal: daysUntil(s.nextRenewalDate),
    })),
    activeCount: activeItems.length,
    pausedCount: data.subscriptions.length - activeItems.length,
    monthlyTotal,
    yearlyProjection: roundMoney(monthlyTotal * 12),
    currency: data.settings.currency,
  };
}

export async function addSubscription(input: AddSubscriptionInput): Promise<Subscription> {
  const data = await readTrackerData();
  const subscription: Subscription = {
    id: generateId("sub"),
    name: input.name.trim(),
    amount: roundMoney(input.amount),
    cycle: input.cycle,
    category: input.category,
    nextRenewalDate: input.nextRenewalDate,
    status: input.status ?? "active",
    notes: input.notes?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  data.subscriptions.push(subscription);
  await writeTrackerData(data);
  return subscription;
}

export async function updateSubscription(
  id: string,
  patch: Partial<AddSubscriptionInput>
): Promise<Subscription | null> {
  const data = await readTrackerData();
  const idx = data.subscriptions.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  const current = data.subscriptions[idx];
  const updated: Subscription = {
    ...current,
    ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
    ...(patch.amount !== undefined ? { amount: roundMoney(patch.amount) } : {}),
    ...(patch.cycle !== undefined ? { cycle: patch.cycle } : {}),
    ...(patch.category !== undefined ? { category: patch.category } : {}),
    ...(patch.nextRenewalDate !== undefined ? { nextRenewalDate: patch.nextRenewalDate } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes.trim() || undefined } : {}),
  };

  data.subscriptions[idx] = updated;
  await writeTrackerData(data);
  return updated;
}

export async function deleteSubscription(id: string): Promise<Subscription | null> {
  const data = await readTrackerData();
  const idx = data.subscriptions.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  const [removed] = data.subscriptions.splice(idx, 1);
  await writeTrackerData(data);
  return removed;
}

export async function getUpcomingRenewals(days = 30) {
  const data = await readTrackerData();
  const items = data.subscriptions
    .filter((s) => s.status === "active")
    .map((s) => ({
      ...s,
      daysUntilRenewal: daysUntil(s.nextRenewalDate),
      monthlyCost: monthlyEquivalent(s.amount, s.cycle),
    }))
    .filter((s) => s.daysUntilRenewal >= 0 && s.daysUntilRenewal <= days)
    .sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal);

  return {
    windowDays: days,
    count: items.length,
    totalDue: roundMoney(items.reduce((sum, s) => sum + s.amount, 0)),
    renewals: items,
    currency: data.settings.currency,
  };
}

export async function getMonthlySummary(month?: string) {
  const targetMonth = month || getCurrentMonthISO();
  const data = await readTrackerData();

  const monthExpenses = data.expenses.filter((e) => e.date.startsWith(targetMonth));
  const totalExpenses = roundMoney(monthExpenses.reduce((sum, e) => sum + e.amount, 0));

  const categoryTotalsMap = new Map<ExpenseCategory, number>();
  for (const exp of monthExpenses) {
    categoryTotalsMap.set(exp.category, roundMoney((categoryTotalsMap.get(exp.category) ?? 0) + exp.amount));
  }

  const categoryBreakdown = Array.from(categoryTotalsMap.entries())
    .map(([category, spent]) => {
      const budget = data.settings.categoryBudgets[category];
      return {
        category,
        spent,
        percentageOfTotal: totalExpenses > 0 ? roundMoney((spent / totalExpenses) * 100) : 0,
        budget: budget ?? null,
        remaining: budget !== undefined ? roundMoney(budget - spent) : null,
      };
    })
    .sort((a, b) => b.spent - a.spent);

  const activeSubs = data.subscriptions.filter((s) => s.status === "active");
  const monthlySubscriptions = roundMoney(
    activeSubs.reduce((sum, s) => sum + monthlyEquivalent(s.amount, s.cycle), 0)
  );

  const monthlyBudget = data.settings.monthlyBudget;
  const remaining = roundMoney(monthlyBudget - totalExpenses);
  const percentUsed = monthlyBudget > 0 ? roundMoney((totalExpenses / monthlyBudget) * 100) : 0;

  return {
    month: targetMonth,
    currency: data.settings.currency,
    expenseCount: monthExpenses.length,
    totalExpenses,
    monthlyBudget,
    remainingBudget: remaining,
    percentBudgetUsed: percentUsed,
    isOverBudget: totalExpenses > monthlyBudget,
    monthlySubscriptions,
    combinedMonthlyRunRate: roundMoney(totalExpenses + monthlySubscriptions),
    yearlySubscriptionProjection: roundMoney(monthlySubscriptions * 12),
    categoryBreakdown,
    topExpenses: [...monthExpenses].sort((a, b) => b.amount - a.amount).slice(0, 5),
  };
}

export async function checkBudgetStatus(month?: string) {
  const targetMonth = month || getCurrentMonthISO();
  const data = await readTrackerData();
  const summary = await getMonthlySummary(targetMonth);

  const categories = EXPENSE_CATEGORIES.map((category) => {
    const budget = data.settings.categoryBudgets[category] ?? 0;
    const spent =
      summary.categoryBreakdown.find((c) => c.category === category)?.spent ?? 0;
    const percentUsed = budget > 0 ? roundMoney((spent / budget) * 100) : 0;
    const status: "ok" | "warning" | "over" | "untracked" =
      budget === 0
        ? "untracked"
        : spent > budget
        ? "over"
        : percentUsed >= 80
        ? "warning"
        : "ok";
    return {
      category,
      budget,
      spent,
      remaining: budget > 0 ? roundMoney(budget - spent) : null,
      percentUsed,
      status,
    };
  }).filter((c) => c.budget > 0 || c.spent > 0);

  return {
    month: targetMonth,
    currency: data.settings.currency,
    overall: {
      budget: summary.monthlyBudget,
      spent: summary.totalExpenses,
      remaining: summary.remainingBudget,
      percentUsed: summary.percentBudgetUsed,
      status: (summary.totalExpenses > summary.monthlyBudget
        ? "over"
        : summary.percentBudgetUsed >= 80
        ? "warning"
        : "ok") as "ok" | "warning" | "over",
    },
    categories,
  };
}

export async function updateSettings(patch: {
  currency?: CurrencyCode;
  monthlyBudget?: number;
  categoryBudgets?: Partial<Record<ExpenseCategory, number>>;
}): Promise<BudgetSettings> {
  const data = await readTrackerData();
  data.settings = {
    ...data.settings,
    ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
    ...(patch.monthlyBudget !== undefined
      ? { monthlyBudget: roundMoney(Math.max(0, patch.monthlyBudget)) }
      : {}),
    ...(patch.categoryBudgets !== undefined
      ? {
          categoryBudgets: {
            ...data.settings.categoryBudgets,
            ...Object.fromEntries(
              Object.entries(patch.categoryBudgets).map(([k, v]) => [
                k,
                v === undefined ? undefined : roundMoney(Math.max(0, v)),
              ])
            ),
          },
        }
      : {}),
  };

  await writeTrackerData(data);
  return data.settings;
}

export async function getDashboardSnapshot(month?: string) {
  const targetMonth = month || getCurrentMonthISO();
  const data = await readTrackerData();
  const [summary, budgetStatus, subscriptions, upcoming] = await Promise.all([
    getMonthlySummary(targetMonth),
    checkBudgetStatus(targetMonth),
    listSubscriptions("all"),
    getUpcomingRenewals(30),
  ]);

  const monthSet = new Set<string>([getCurrentMonthISO(), targetMonth]);
  for (const e of data.expenses) {
    monthSet.add(e.date.slice(0, 7));
  }
  const availableMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

  const recentExpenses = [...data.expenses]
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));

  return {
    month: targetMonth,
    availableMonths,
    settings: data.settings,
    summary,
    budgetStatus,
    expenses: recentExpenses,
    subscriptions: subscriptions.subscriptions,
    subscriptionStats: {
      activeCount: subscriptions.activeCount,
      pausedCount: subscriptions.pausedCount,
      monthlyTotal: subscriptions.monthlyTotal,
      yearlyProjection: subscriptions.yearlyProjection,
    },
    upcomingRenewals: upcoming.renewals,
    runtime: getRuntimeInfo(),
    updatedAt: data.updatedAt,
  };
}

export async function resetToSampleData() {
  const seed = createSeedData();
  await writeTrackerData(seed);
  return seed;
}
