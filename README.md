# LedgerMCP — Personal Expense & Subscription Tracker

A simple, clean **Next.js** web app for tracking personal expenses, recurring subscriptions, and budgets — with a built-in **Model Context Protocol (MCP)** server at `/api/mcp` that deploys straight to **Vercel** and connects to **Claude**.

## Features

- **Overview Dashboard**: Monthly spend, budget remaining, active subscription monthly cost & yearly projection, category breakdown, upcoming renewals, and recent expenses.
- **Expenses Manager**: Quick-add modal (`Ctrl+K` / `⌘+K`), search, filter by category/month, and delete.
- **Subscriptions Tracker**: Weekly/monthly/quarterly/yearly billing normalization, renewal countdowns, pause/resume, add/delete.
- **Budgets & Settings**: Overall and per-category monthly limits + display currency (`USD`, `INR`, `EUR`, `GBP`, `CAD`, `AUD`).
- **Built-in MCP Server (`/api/mcp`)**: 10 ready-to-use tools over **Streamable HTTP**, with an interactive **MCP & Claude** tab right inside the website to test tools and copy Claude configs.

### Included MCP Tools

| Tool | Description |
| --- | --- |
| `add_expense` | Log a new expense |
| `list_expenses` | Filter expenses by month, category, or search term |
| `delete_expense` | Delete an expense by ID |
| `get_monthly_summary` | Totals, remaining budget, category breakdown, subscription run rate |
| `check_budget_status` | Overall & per-category `ok` / `warning` / `over` status |
| `set_budget` | Update monthly or per-category budgets |
| `list_subscriptions` | List active/paused subscriptions with monthly & yearly totals |
| `add_subscription` | Add a recurring subscription |
| `manage_subscription` | Pause, resume, or delete a subscription |
| `get_upcoming_renewals` | Find subscriptions renewing within `N` days |

---

## 1. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- Out of the box, data is saved locally in `./data/tracker.json` (git-ignored) and pre-seeded with sample data.
- Visit the **MCP & Claude** tab to test any MCP tool directly in the browser.

---

## 2. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: LedgerMCP expense & subscription tracker"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## 3. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repository.
2. Click **Deploy** (zero build configuration required).
3. *(Recommended)* Add persistent storage so data survives serverless cold starts:
   - In your Vercel project, open **Storage** → **Browse Marketplace** → add **Upstash Redis** (free tier).
   - Vercel automatically injects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
4. *(Recommended)* Protect your MCP endpoint:
   - In Vercel → **Settings** → **Environment Variables**, add `MCP_API_KEY` with a strong secret string.
   - Redeploy so the environment variables take effect.

---

## 4. Connect Claude to Your MCP Server

Your live MCP endpoint URL is:

```
https://<your-vercel-app>.vercel.app/api/mcp
```

### Option A: Claude Desktop (`claude_desktop_config.json`)

Add this entry (or copy the exact generated snippet from the **MCP & Claude** tab in your app):

```json
{
  "mcpServers": {
    "expense-tracker": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://<your-vercel-app>.vercel.app/api/mcp",
        "--header",
        "Authorization:Bearer YOUR_MCP_API_KEY"
      ]
    }
  }
}
```

Restart Claude Desktop, and you can start asking things like:
- *"I just spent 18.50 on lunch at a cafe, log it under Food & Dining."*
- *"How much budget do I have left this month?"*
- *"Which subscriptions are renewing in the next 14 days?"*

### Option B: Claude.ai Remote Connector

Go to **Claude.ai → Settings → Connectors → Add custom connector** and enter your `/api/mcp` URL (if `MCP_API_KEY` is enabled, use an OAuth/proxy gateway or keep `MCP_API_KEY` in the header via Claude Desktop / `mcp-remote`).

---

## Project Structure

```text
src/
  app/
    api/
      dashboard/route.ts        # Aggregated dashboard snapshot
      expenses/route.ts         # GET, POST expenses
      expenses/[id]/route.ts    # PATCH, DELETE expense
      subscriptions/route.ts    # GET, POST subscriptions
      subscriptions/[id]/route.ts
      settings/route.ts         # Currency & budget settings
      reset/route.ts            # Reset to sample data
      mcp/route.ts              # Streamable HTTP MCP server for Claude
      mcp/test/route.ts         # In-app sandbox runner
    layout.tsx
    page.tsx
  components/
    DashboardApp.tsx
    OverviewTab.tsx
    ExpensesTab.tsx
    SubscriptionsTab.tsx
    BudgetsTab.tsx
    McpTab.tsx
    QuickAddModal.tsx
  lib/
    types.ts                    # Shared domain types
    utils.ts                    # Formatting, dates, seed data
    storage.ts                  # Upstash Redis / local JSON / memory store
    tracker.ts                  # Shared business logic
    mcp-catalog.ts              # Browser-safe tool docs & sample args
    mcp-tools.ts                # Zod schemas & tool execution
```
