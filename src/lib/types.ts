export const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Transport",
  "Bills & Utilities",
  "Entertainment",
  "Shopping",
  "Health",
  "Software & SaaS",
  "Travel",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_METHODS = [
  "Card",
  "Cash",
  "UPI",
  "Bank Transfer",
  "Wallet",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const BILLING_CYCLES = ["weekly", "monthly", "quarterly", "yearly"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const SUPPORTED_CURRENCIES = [
  { code: "USD", label: "US Dollar ($)", locale: "en-US" },
  { code: "INR", label: "Indian Rupee (₹)", locale: "en-IN" },
  { code: "EUR", label: "Euro (€)", locale: "de-DE" },
  { code: "GBP", label: "British Pound (£)", locale: "en-GB" },
  { code: "CAD", label: "Canadian Dollar (CA$)", locale: "en-CA" },
  { code: "AUD", label: "Australian Dollar (A$)", locale: "en-AU" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  cycle: BillingCycle;
  category: ExpenseCategory;
  nextRenewalDate: string; // YYYY-MM-DD
  status: "active" | "paused";
  notes?: string;
  createdAt: string;
}

export interface BudgetSettings {
  currency: CurrencyCode;
  monthlyBudget: number;
  categoryBudgets: Partial<Record<ExpenseCategory, number>>;
}

export interface TrackerData {
  expenses: Expense[];
  subscriptions: Subscription[];
  settings: BudgetSettings;
  updatedAt: string;
}

export type StorageMode = "redis" | "local-file" | "memory";

export interface RuntimeInfo {
  storageMode: StorageMode;
  authEnabled: boolean;
  isProduction: boolean;
  warning?: string;
}

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  "Food & Dining": "#f97316",
  Groceries: "#10b981",
  Transport: "#3b82f6",
  "Bills & Utilities": "#6366f1",
  Entertainment: "#ec4899",
  Shopping: "#a855f7",
  Health: "#14b8a6",
  "Software & SaaS": "#0ea5e9",
  Travel: "#eab308",
  Other: "#64748b",
};
