import type {
  BudgetSettings,
  CurrencyCode,
  Expense,
  ExpenseCategory,
  RuntimeInfo,
  Subscription,
} from "@/lib/types";

export interface EnrichedSubscription extends Subscription {
  monthlyCost: number;
  daysUntilRenewal: number;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  spent: number;
  percentageOfTotal: number;
  budget: number | null;
  remaining: number | null;
}

export interface BudgetStatusItem {
  category: ExpenseCategory;
  budget: number;
  spent: number;
  remaining: number | null;
  percentUsed: number;
  status: "ok" | "warning" | "over" | "untracked";
}

export interface DashboardSnapshot {
  month: string;
  availableMonths: string[];
  settings: BudgetSettings;
  summary: {
    month: string;
    currency: CurrencyCode;
    expenseCount: number;
    totalExpenses: number;
    monthlyBudget: number;
    remainingBudget: number;
    percentBudgetUsed: number;
    isOverBudget: boolean;
    monthlySubscriptions: number;
    combinedMonthlyRunRate: number;
    yearlySubscriptionProjection: number;
    categoryBreakdown: CategoryBreakdownItem[];
    topExpenses: Expense[];
  };
  budgetStatus: {
    month: string;
    currency: CurrencyCode;
    overall: {
      budget: number;
      spent: number;
      remaining: number;
      percentUsed: number;
      status: "ok" | "warning" | "over";
    };
    categories: BudgetStatusItem[];
  };
  expenses: Expense[];
  subscriptions: EnrichedSubscription[];
  subscriptionStats: {
    activeCount: number;
    pausedCount: number;
    monthlyTotal: number;
    yearlyProjection: number;
  };
  upcomingRenewals: EnrichedSubscription[];
  runtime: RuntimeInfo;
  updatedAt: string;
}

export type TabKey = "overview" | "expenses" | "subscriptions" | "budgets" | "mcp";
