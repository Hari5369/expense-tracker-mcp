import { BILLING_CYCLES, EXPENSE_CATEGORIES, PAYMENT_METHODS } from "./types";

export interface ToolParamDoc {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface McpToolMeta {
  name: string;
  title: string;
  description: string;
  category: "expenses" | "budgets" | "subscriptions";
  params: ToolParamDoc[];
  sampleArgs: Record<string, unknown>;
}

export const MCP_TOOL_CATALOG: McpToolMeta[] = [
  {
    name: "add_expense",
    title: "Add Expense",
    description: "Log a new personal expense with amount, category, date, and payment method.",
    category: "expenses",
    params: [
      { name: "title", type: "string", required: true, description: "Short description of the expense" },
      { name: "amount", type: "number", required: true, description: "Positive amount spent" },
      { name: "category", type: "enum", required: true, description: EXPENSE_CATEGORIES.join(", ") },
      { name: "date", type: "string", required: false, description: "YYYY-MM-DD (defaults to today)" },
      { name: "paymentMethod", type: "enum", required: false, description: PAYMENT_METHODS.join(", ") },
      { name: "notes", type: "string", required: false, description: "Optional note" },
    ],
    sampleArgs: {
      title: "Team Lunch Tacos",
      amount: 18.5,
      category: "Food & Dining",
      paymentMethod: "Card",
      notes: "Logged from MCP test sandbox",
    },
  },
  {
    name: "list_expenses",
    title: "List Expenses",
    description: "List and filter recorded expenses by month (YYYY-MM), category, or search term.",
    category: "expenses",
    params: [
      { name: "month", type: "string", required: false, description: "Filter by YYYY-MM or 'all'" },
      { name: "category", type: "enum", required: false, description: "Filter by category" },
      { name: "search", type: "string", required: false, description: "Search title or notes" },
      { name: "limit", type: "number", required: false, description: "Max items to return" },
    ],
    sampleArgs: { limit: 10 },
  },
  {
    name: "delete_expense",
    title: "Delete Expense",
    description: "Delete a recorded expense by its ID.",
    category: "expenses",
    params: [{ name: "id", type: "string", required: true, description: "Expense ID (e.g. exp_...)" }],
    sampleArgs: { id: "exp_replace_me" },
  },
  {
    name: "get_monthly_summary",
    title: "Monthly Summary",
    description: "Get spending totals, budget remaining, category breakdown, top expenses, and subscription run rate for a month.",
    category: "budgets",
    params: [{ name: "month", type: "string", required: false, description: "Month in YYYY-MM format (defaults to current month)" }],
    sampleArgs: {},
  },
  {
    name: "check_budget_status",
    title: "Check Budget Status",
    description: "Check overall and per-category budget usage with ok/warning/over status flags.",
    category: "budgets",
    params: [{ name: "month", type: "string", required: false, description: "Month in YYYY-MM format (defaults to current month)" }],
    sampleArgs: {},
  },
  {
    name: "set_budget",
    title: "Set Budget",
    description: "Update the overall monthly budget or a specific category budget.",
    category: "budgets",
    params: [
      { name: "monthlyBudget", type: "number", required: false, description: "New overall monthly budget" },
      { name: "category", type: "enum", required: false, description: "Optional category to update" },
      { name: "categoryBudget", type: "number", required: false, description: "Monthly limit for the specified category" },
    ],
    sampleArgs: { monthlyBudget: 1500 },
  },
  {
    name: "list_subscriptions",
    title: "List Subscriptions",
    description: "List recurring subscriptions with normalized monthly cost and yearly projection.",
    category: "subscriptions",
    params: [{ name: "status", type: "enum", required: false, description: "active, paused, or all" }],
    sampleArgs: { status: "active" },
  },
  {
    name: "add_subscription",
    title: "Add Subscription",
    description: "Add a new recurring subscription with billing cycle and next renewal date.",
    category: "subscriptions",
    params: [
      { name: "name", type: "string", required: true, description: "Service or subscription name" },
      { name: "amount", type: "number", required: true, description: "Recurring charge amount" },
      { name: "cycle", type: "enum", required: true, description: BILLING_CYCLES.join(", ") },
      { name: "category", type: "enum", required: true, description: EXPENSE_CATEGORIES.join(", ") },
      { name: "nextRenewalDate", type: "string", required: true, description: "Next renewal date (YYYY-MM-DD)" },
      { name: "notes", type: "string", required: false, description: "Optional note" },
    ],
    sampleArgs: {
      name: "Notion Plus",
      amount: 10,
      cycle: "monthly",
      category: "Software & SaaS",
      nextRenewalDate: "2027-01-15",
    },
  },
  {
    name: "manage_subscription",
    title: "Manage Subscription",
    description: "Pause, resume, or delete an existing subscription by ID.",
    category: "subscriptions",
    params: [
      { name: "id", type: "string", required: true, description: "Subscription ID (e.g. sub_...)" },
      { name: "action", type: "enum", required: true, description: "pause, resume, or delete" },
    ],
    sampleArgs: { id: "sub_replace_me", action: "pause" },
  },
  {
    name: "get_upcoming_renewals",
    title: "Upcoming Renewals",
    description: "List active subscriptions renewing within the next N days (default 30).",
    category: "subscriptions",
    params: [{ name: "days", type: "number", required: false, description: "Lookahead window in days (1-365)" }],
    sampleArgs: { days: 30 },
  },
];
