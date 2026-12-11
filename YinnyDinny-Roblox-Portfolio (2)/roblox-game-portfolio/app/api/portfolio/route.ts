import { NextResponse } from "next/server";
import { studioGroups, standaloneExperience } from "@/lib/catalog";
import { discoverGroupGames, resolvePlace } from "@/lib/roblox";
import { getDb } from "@/lib/db";
import { persistGameSnapshot } from "@/lib/store";

export const revalidate = 300;
export const maxDuration = 60;

export async function GET() {
  const groupResults = await Promise.all(studioGroups.map(async (group) => {
    try {
      const games = await discoverGroupGames(group.id);
      return { groupId: group.id, games, error: null };
    } catch (error) {
      return { groupId: group.id, games: [], error: error instanceof Error ? error.message : "Group discovery failed" };
    }
  }));

  let standalone = null;
  let standaloneError: string | null = null;
  try {
    standalone = await resolvePlace(standaloneExperience.placeId);
  } catch (error) {
    standaloneError = error instanceof Error ? error.message : "Experience discovery failed";
  }

  const gamesByUniverse = new Map<string, any>();
  for (const group of groupResults) for (const game of group.games) gamesByUniverse.set(game.universeId, game);
  if (standalone) gamesByUniverse.set(standalone.universeId, standalone);
  const games = [...gamesByUniverse.values()];

  const db = getDb();
  const checkedAt = new Date().toISOString();
  let storedHistoryCount = 0;
  let outputGames: any[] = games.map((game) => ({ ...game, id: game.universeId, lastFetchedAt: checkedAt, snapshots: [] }));
  if (db) {
    // Refresh discovered entries, then merge every saved entry so custom imports
    // remain visible even when they do not belong to one of the starter groups.
    await Promise.allSettled(games.map((game) => persistGameSnapshot(game)));
    storedHistoryCount = await db.snapshot.count().catch(() => 0);
    const stored = await db.game.findMany({ include: { snapshots: { orderBy: { recordedAt: "desc" }, take: 30 } } });
    const byUniverse = new Map(stored.map((game) => [game.universeId, game]));
    const discoveredIds = new Set(games.map((game) => game.universeId));
    for (const saved of stored) {
      if (discoveredIds.has(saved.universeId)) continue;
      games.push({
        universeId: saved.universeId,
        placeId: saved.placeId,
        name: saved.name,
        description: saved.description,
        creatorName: saved.creatorName,
        creatorType: saved.creatorType,
        sourceGroupId: saved.sourceGroupId,
        sourceGroupName: saved.sourceGroupName,
        robloxUrl: saved.robloxUrl,
        iconUrl: saved.iconUrl,
        thumbnailUrl: saved.thumbnailUrl,
        createdOnRoblox: saved.createdOnRoblox?.toISOString() ?? null,
        updatedOnRoblox: saved.updatedOnRoblox?.toISOString() ?? null,
        visits: saved.visits == null ? null : Number(saved.visits),
        playing: saved.playing,
        favorites: saved.favorites,
        upVotes: saved.upVotes,
        downVotes: saved.downVotes
      });
    }
    outputGames = games.map((game) => {
      const saved = byUniverse.get(game.universeId);
      return saved
        ? { ...game, id: saved.id, lastFetchedAt: saved.lastFetchedAt, snapshots: saved.snapshots.map((snapshot) => ({ ...snapshot, visits: snapshot.visits == null ? null : Number(snapshot.visits) })) }
        : { ...game, id: game.universeId, lastFetchedAt: checkedAt, snapshots: [] };
    });
  }

  return NextResponse.json({
    groups: studioGroups,
    games: outputGames,
    groupErrors: groupResults.filter((x) => x.error).map(({ groupId, error }) => ({ groupId, error })),
    standaloneError,
    persistenceEnabled: Boolean(db),
    historyReady: storedHistoryCount > 1,
    lastCheckedAt: checkedAt
  }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
}
