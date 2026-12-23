import { z } from "zod";
import {
  addExpense,
  addSubscription,
  checkBudgetStatus,
  deleteExpense,
  deleteSubscription,
  getMonthlySummary,
  getUpcomingRenewals,
  listExpenses,
  listSubscriptions,
  updateSettings,
  updateSubscription,
} from "./tracker";
import { BILLING_CYCLES, EXPENSE_CATEGORIES, PAYMENT_METHODS } from "./types";
export { MCP_TOOL_CATALOG, type McpToolMeta, type ToolParamDoc } from "./mcp-catalog";

const categoryEnum = z.enum(EXPENSE_CATEGORIES);
const paymentEnum = z.enum(PAYMENT_METHODS);
const cycleEnum = z.enum(BILLING_CYCLES);

export const toolSchemas = {
  add_expense: {
    title: z.string().min(1).describe("Short description of the expense"),
    amount: z.number().positive().describe("Amount spent (must be positive)"),
    category: categoryEnum.describe("Expense category"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
      .optional()
      .describe("Date of expense in YYYY-MM-DD format (defaults to today)"),
    paymentMethod: paymentEnum.optional().describe("Payment method (defaults to Card)"),
    notes: z.string().optional().describe("Optional notes"),
  },
  list_expenses: {
    month: z.string().optional().describe("Filter by month YYYY-MM or 'all'"),
    category: z.union([categoryEnum, z.literal("all")]).optional().describe("Filter by category"),
    search: z.string().optional().describe("Search text in title or notes"),
    limit: z.number().int().min(1).max(200).optional().describe("Maximum results to return"),
  },
  delete_expense: {
    id: z.string().min(1).describe("Expense ID to delete"),
  },
  get_monthly_summary: {
    month: z
      .string()
      .regex(/^\d{4}-\d{2}$/, "Use YYYY-MM")
      .optional()
      .describe("Month in YYYY-MM format (defaults to current month)"),
  },
  check_budget_status: {
    month: z
      .string()
      .regex(/^\d{4}-\d{2}$/, "Use YYYY-MM")
      .optional()
      .describe("Month in YYYY-MM format (defaults to current month)"),
  },
  set_budget: {
    monthlyBudget: z.number().min(0).optional().describe("New overall monthly budget"),
    category: categoryEnum.optional().describe("Category to update budget for"),
    categoryBudget: z.number().min(0).optional().describe("Budget amount for the specified category"),
  },
  list_subscriptions: {
    status: z.enum(["active", "paused", "all"]).optional().describe("Filter by status (defaults to all)"),
  },
  add_subscription: {
    name: z.string().min(1).describe("Subscription name"),
    amount: z.number().positive().describe("Recurring charge amount"),
    cycle: cycleEnum.describe("Billing cycle"),
    category: categoryEnum.describe("Subscription category"),
    nextRenewalDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
      .describe("Next renewal date (YYYY-MM-DD)"),
    notes: z.string().optional().describe("Optional notes"),
  },
  manage_subscription: {
    id: z.string().min(1).describe("Subscription ID"),
    action: z.enum(["pause", "resume", "delete"]).describe("Action to perform"),
  },
  get_upcoming_renewals: {
    days: z.number().int().min(1).max(365).optional().describe("Lookahead days (defaults to 30)"),
  },
};

export async function executeMcpTool(name: string, rawArgs: Record<string, unknown> = {}) {
  switch (name) {
    case "add_expense": {
      const args = z.object(toolSchemas.add_expense).parse(rawArgs);
      const expense = await addExpense(args);
      return { ok: true, message: `Added expense "${expense.title}" (${expense.amount})`, expense };
    }
    case "list_expenses": {
      const args = z.object(toolSchemas.list_expenses).parse(rawArgs);
      return listExpenses(args);
    }
    case "delete_expense": {
      const args = z.object(toolSchemas.delete_expense).parse(rawArgs);
      const deleted = await deleteExpense(args.id);
      if (!deleted) return { ok: false, error: `No expense found with id "${args.id}"` };
      return { ok: true, message: `Deleted expense "${deleted.title}"`, deleted };
    }
    case "get_monthly_summary": {
      const args = z.object(toolSchemas.get_monthly_summary).parse(rawArgs);
      return getMonthlySummary(args.month);
    }
    case "check_budget_status": {
      const args = z.object(toolSchemas.check_budget_status).parse(rawArgs);
      return checkBudgetStatus(args.month);
    }
    case "set_budget": {
      const args = z.object(toolSchemas.set_budget).parse(rawArgs);
      const patch: Parameters<typeof updateSettings>[0] = {};
      if (args.monthlyBudget !== undefined) {
        patch.monthlyBudget = args.monthlyBudget;
      }
      if (args.category && args.categoryBudget !== undefined) {
        patch.categoryBudgets = { [args.category]: args.categoryBudget };
      }
      if (patch.monthlyBudget === undefined && !patch.categoryBudgets) {
        return {
          ok: false,
          error: "Provide monthlyBudget, or both category and categoryBudget.",
        };
      }
      const settings = await updateSettings(patch);
      return { ok: true, message: "Budget updated successfully", settings };
    }
    case "list_subscriptions": {
      const args = z.object(toolSchemas.list_subscriptions).parse(rawArgs);
      return listSubscriptions(args.status ?? "all");
    }
    case "add_subscription": {
      const args = z.object(toolSchemas.add_subscription).parse(rawArgs);
      const subscription = await addSubscription(args);
      return {
        ok: true,
        message: `Added subscription "${subscription.name}" (${subscription.amount}/${subscription.cycle})`,
        subscription,
      };
    }
    case "manage_subscription": {
      const args = z.object(toolSchemas.manage_subscription).parse(rawArgs);
      if (args.action === "delete") {
        const deleted = await deleteSubscription(args.id);
        if (!deleted) return { ok: false, error: `No subscription found with id "${args.id}"` };
        return { ok: true, message: `Deleted subscription "${deleted.name}"`, deleted };
      }
      const nextStatus = args.action === "pause" ? "paused" : "active";
      const updated = await updateSubscription(args.id, { status: nextStatus });
      if (!updated) return { ok: false, error: `No subscription found with id "${args.id}"` };
      return {
        ok: true,
        message: `Subscription "${updated.name}" is now ${nextStatus}`,
        subscription: updated,
      };
    }
    case "get_upcoming_renewals": {
      const args = z.object(toolSchemas.get_upcoming_renewals).parse(rawArgs);
      return getUpcomingRenewals(args.days ?? 30);
    }
    default:
      throw new Error(`Unknown MCP tool: ${name}`);
  }
}
