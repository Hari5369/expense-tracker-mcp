import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LedgerMCP — Expense & Subscription Tracker",
  description:
    "Simple personal expense and subscription tracker with a built-in Model Context Protocol (MCP) server for Claude.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-emerald-100 selection:text-emerald-900">
        {children}
      </body>
    </html>
  );
}
