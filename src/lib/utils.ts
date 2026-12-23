import {
  type BillingCycle,
  type CurrencyCode,
  type Expense,
  type ExpenseCategory,
  SUPPORTED_CURRENCIES,
  type Subscription,
  type TrackerData,
} from "./types";

export function formatCurrency(amount: number, currency: CurrencyCode = "USD"): string {
  const meta = SUPPORTED_CURRENCIES.find((c) => c.code === currency) ?? SUPPORTED_CURRENCIES[0];
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: "currency",
      currency: meta.code,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthISO(): string {
  return getTodayISO().slice(0, 7);
}

export function addDaysISO(days: number, fromDate?: Date): string {
  const d = fromDate ? new Date(fromDate) : new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function daysUntil(dateISO: string): number {
  const today = new Date(`${getTodayISO()}T00:00:00Z`);
  const target = new Date(`${dateISO}T00:00:00Z`);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function monthlyEquivalent(amount: number, cycle: BillingCycle): number {
  switch (cycle) {
    case "weekly":
      return roundMoney((amount * 52) / 12);
    case "monthly":
      return roundMoney(amount);
    case "quarterly":
      return roundMoney(amount / 3);
    case "yearly":
      return roundMoney(amount / 12);
  }
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function createSeedData(): TrackerData {
  const now = new Date().toISOString();
  const monthStart = `${getCurrentMonthISO()}-01`;
  const day = (offsetFromToday: number) => {
    const candidate = addDaysISO(offsetFromToday);
    // Keep sample expenses within the current month when possible
    if (offsetFromToday <= 0 && candidate.slice(0, 7) !== getCurrentMonthISO()) {
      return monthStart;
    }
    return candidate;
  };

  const expenses: Expense[] = [
    {
      id: "exp_seed_1",
      title: "Whole Foods Grocery Run",
      amount: 84.5,
      category: "Groceries",
      date: day(-1),
      paymentMethod: "Card",
      notes: "Weekly produce and essentials",
      createdAt: now,
    },
    {
      id: "exp_seed_2",
      title: "Coffee & Breakfast Sandwich",
      amount: 12.75,
      category: "Food & Dining",
      date: day(0),
      paymentMethod: "Card",
      createdAt: now,
    },
    {
      id: "exp_seed_3",
      title: "Metro Pass Top-Up",
      amount: 35,
      category: "Transport",
      date: day(-3),
      paymentMethod: "Wallet",
      createdAt: now,
    },
    {
      id: "exp_seed_4",
      title: "Electricity & Internet Bill",
      amount: 118.4,
      category: "Bills & Utilities",
      date: day(-5),
      paymentMethod: "Bank Transfer",
      createdAt: now,
    },
    {
      id: "exp_seed_5",
      title: "Dinner with Friends",
      amount: 64,
      category: "Food & Dining",
      date: day(-2),
      paymentMethod: "Card",
      notes: "Thai restaurant downtown",
      createdAt: now,
    },
    {
      id: "exp_seed_6",
      title: "Running Shoes",
      amount: 95,
      category: "Shopping",
      date: day(-6),
      paymentMethod: "Card",
      createdAt: now,
    },
    {
      id: "exp_seed_7",
      title: "Movie Night Tickets",
      amount: 28,
      category: "Entertainment",
      date: day(-4),
      paymentMethod: "Card",
      createdAt: now,
    },
  ];

  const subscriptions: Subscription[] = [
    {
      id: "sub_seed_1",
      name: "Claude Pro",
      amount: 20,
      cycle: "monthly",
      category: "Software & SaaS",
      nextRenewalDate: addDaysISO(6),
      status: "active",
      notes: "AI assistant plan",
      createdAt: now,
    },
    {
      id: "sub_seed_2",
      name: "Spotify Duo",
      amount: 16.99,
      cycle: "monthly",
      category: "Entertainment",
      nextRenewalDate: addDaysISO(12),
      status: "active",
      createdAt: now,
    },
    {
      id: "sub_seed_3",
      name: "GitHub Pro",
      amount: 48,
      cycle: "yearly",
      category: "Software & SaaS",
      nextRenewalDate: addDaysISO(24),
      status: "active",
      notes: "Annual renewal",
      createdAt: now,
    },
    {
      id: "sub_seed_4",
      name: "Gym Membership",
      amount: 45,
      cycle: "monthly",
      category: "Health",
      nextRenewalDate: addDaysISO(3),
      status: "active",
      createdAt: now,
    },
    {
      id: "sub_seed_5",
      name: "Cloud Storage (2TB)",
      amount: 9.99,
      cycle: "monthly",
      category: "Software & SaaS",
      nextRenewalDate: addDaysISO(19),
      status: "paused",
      notes: "Paused for review",
      createdAt: now,
    },
  ];

  const categoryBudgets: Partial<Record<ExpenseCategory, number>> = {
    "Food & Dining": 250,
    Groceries: 300,
    Transport: 120,
    "Bills & Utilities": 200,
    Entertainment: 100,
    Shopping: 200,
    "Software & SaaS": 80,
  };

  return {
    expenses,
    subscriptions,
    settings: {
      currency: "USD",
      monthlyBudget: 1200,
      categoryBudgets,
    },
    updatedAt: now,
  };
}

export function formatMonthLabel(monthISO: string): string {
  const [y, m] = monthISO.split("-").map(Number);
  if (!y || !m) return monthISO;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function formatShortDate(dateISO: string): string {
  const d = new Date(`${dateISO}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateISO;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
