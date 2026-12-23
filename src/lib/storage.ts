import { Redis } from "@upstash/redis";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RuntimeInfo, StorageMode, TrackerData } from "./types";
import { createSeedData } from "./utils";

const REDIS_KEY = "expense-tracker-mcp:v1";
const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, "tracker.json");

// Global in-memory fallback (survives warm lambda invocations when no DB is configured)
const globalForStore = globalThis as typeof globalThis & {
  __expenseTrackerMemoryStore?: TrackerData;
};

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export function detectStorageMode(): StorageMode {
  if (getRedisClient()) return "redis";
  // On Vercel without Redis configured, the filesystem is read-only.
  if (process.env.VERCEL) return "memory";
  return "local-file";
}

export function getRuntimeInfo(): RuntimeInfo {
  const storageMode = detectStorageMode();
  const authEnabled = Boolean(process.env.MCP_API_KEY?.trim());
  const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

  let warning: string | undefined;
  if (storageMode === "memory") {
    warning =
      "Running with temporary in-memory storage on Vercel. Connect Upstash Redis (free tier) so data persists across deployments and cold starts.";
  } else if (isProduction && !authEnabled) {
    warning =
      "MCP_API_KEY is not set. Add MCP_API_KEY in your Vercel environment variables to protect your /api/mcp endpoint.";
  }

  return {
    storageMode,
    authEnabled,
    isProduction,
    warning,
  };
}

export async function readTrackerData(): Promise<TrackerData> {
  const redis = getRedisClient();

  if (redis) {
    const existing = await redis.get<TrackerData>(REDIS_KEY);
    if (existing && Array.isArray(existing.expenses) && Array.isArray(existing.subscriptions)) {
      return existing;
    }
    const seed = createSeedData();
    await redis.set(REDIS_KEY, seed);
    return seed;
  }

  if (process.env.VERCEL) {
    if (!globalForStore.__expenseTrackerMemoryStore) {
      globalForStore.__expenseTrackerMemoryStore = createSeedData();
    }
    return globalForStore.__expenseTrackerMemoryStore;
  }

  try {
    const raw = await readFile(LOCAL_DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as TrackerData;
    if (parsed && Array.isArray(parsed.expenses) && Array.isArray(parsed.subscriptions)) {
      return parsed;
    }
  } catch {
    // Missing or unreadable file — initialize with seed data.
  }

  const seed = createSeedData();
  await writeTrackerData(seed);
  return seed;
}

export async function writeTrackerData(data: TrackerData): Promise<TrackerData> {
  const updated: TrackerData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  const redis = getRedisClient();
  if (redis) {
    await redis.set(REDIS_KEY, updated);
    return updated;
  }

  if (process.env.VERCEL) {
    globalForStore.__expenseTrackerMemoryStore = updated;
    return updated;
  }

  try {
    await mkdir(LOCAL_DATA_DIR, { recursive: true });
    await writeFile(LOCAL_DATA_FILE, JSON.stringify(updated, null, 2), "utf-8");
  } catch {
    globalForStore.__expenseTrackerMemoryStore = updated;
  }

  return updated;
}
