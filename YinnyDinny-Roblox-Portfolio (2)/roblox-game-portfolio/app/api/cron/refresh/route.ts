import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { discoverGroupGames, resolvePlace } from "@/lib/roblox";
import { studioGroups, standaloneExperience } from "@/lib/catalog";
import { persistGameSnapshot } from "@/lib/store";
import { queryAnalyticsMetric } from "@/lib/analytics";
import type { RobloxGame } from "@/lib/roblox";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });

  // Seed the configured studios and featured experience during scheduled runs too,
  // so the portfolio does not depend on someone opening the website first.
  const justFetched = new Map<string, RobloxGame>();
  for (const group of studioGroups) {
    try {
      const groupGames = await discoverGroupGames(group.id);
      for (const game of groupGames) justFetched.set(game.universeId, game);
      await Promise.allSettled(groupGames.map((game) => persistGameSnapshot(game)));
    } catch {
      // A temporarily unavailable group feed must not prevent other games from refreshing.
    }
  }
  try {
    const featured = await resolvePlace(standaloneExperience.placeId);
    justFetched.set(featured.universeId, featured);
    await persistGameSnapshot(featured);
  } catch {
    // The scheduled run still updates any previously saved games.
  }

  const known = await db.game.findMany();
  const results = [];
  const startTime = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const endTime = new Date().toISOString();
  const analyticsAllowList = new Set((process.env.ROBLOX_ANALYTICS_UNIVERSE_IDS ?? "").split(",").map((value) => value.trim()).filter(Boolean));

  for (const saved of known) {
    try {
      const game = justFetched.get(saved.universeId) ?? await resolvePlace(saved.placeId, saved.sourceGroupId);
      const fresh = await persistGameSnapshot(game);
      let metricsStored = 0;
      if (process.env.ROBLOX_OPEN_CLOUD_API_KEY && fresh && analyticsAllowList.has(game.universeId)) {
        const queries: Array<{ metric: string; key: string; breakdown?: string[]; granularity?: "OneDay" | "OneWeek" | "OneMonth" }> = [
          { metric: "DailyActiveUsers", key: "DailyActiveUsers" },
          { metric: "DailyActiveUsers", key: "DailyActiveUsersWeekly", granularity: "OneWeek" },
          { metric: "DailyActiveUsers", key: "DailyActiveUsersMonthly", granularity: "OneMonth" },
          { metric: "Visits", key: "Visits" },
          { metric: "ForwardD1Retention", key: "ForwardD1Retention" },
          { metric: "DailyActiveUsers", key: "DailyActiveUsers", breakdown: ["IsNewUser"] },
          { metric: "DailyActiveUsers", key: "DailyActiveUsers", breakdown: ["Country"] },
          { metric: "DailyActiveUsers", key: "DailyActiveUsers", breakdown: ["Platform"] }
        ];
        for (const query of queries) {
          try {
            const points = await queryAnalyticsMetric(game.universeId, query.metric, startTime, endTime, query.breakdown, query.granularity ?? "OneDay");
            for (const point of points) {
              const metricKey = query.key;
              const breakdown = JSON.stringify(point.breakdown ?? []);
              await db.metricPoint.upsert({
                where: { gameId_metric_time_breakdown: { gameId: fresh.id, metric: metricKey, time: new Date(point.time), breakdown } },
                create: { gameId: fresh.id, metric: metricKey, time: new Date(point.time), value: point.value, breakdown },
                update: { value: point.value }
              });
              metricsStored++;
            }
          } catch {
            // Analytics permissions and supported dimensions are per experience. Keep public stats when a query is denied.
          }
        }
      }
      results.push({ universeId: game.universeId, ok: true, metricsStored });
    } catch (error) {
      results.push({ universeId: saved.universeId, ok: false, error: error instanceof Error ? error.message : "Refresh failed" });
    }
  }

  return NextResponse.json({ refreshed: results.length, results, completedAt: new Date().toISOString() });
}
