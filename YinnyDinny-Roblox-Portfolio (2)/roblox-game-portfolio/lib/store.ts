import { getDb } from "@/lib/db";
import type { RobloxGame } from "@/lib/roblox";

export async function persistGameSnapshot(game: RobloxGame) {
  const db = getDb();
  if (!db) return null;
  const visits = game.visits == null ? null : BigInt(Math.max(0, Math.trunc(game.visits)));
  const createdOnRoblox = game.createdOnRoblox ? new Date(game.createdOnRoblox) : null;
  const updatedOnRoblox = game.updatedOnRoblox ? new Date(game.updatedOnRoblox) : null;
  const saved = await db.game.upsert({
    where: { universeId: game.universeId },
    create: {
      universeId: game.universeId,
      placeId: game.placeId,
      name: game.name,
      description: game.description,
      creatorName: game.creatorName,
      creatorType: game.creatorType,
      sourceGroupId: game.sourceGroupId,
      sourceGroupName: game.sourceGroupName,
      robloxUrl: game.robloxUrl,
      iconUrl: game.iconUrl,
      thumbnailUrl: game.thumbnailUrl,
      createdOnRoblox,
      updatedOnRoblox,
      visits,
      playing: game.playing,
      favorites: game.favorites,
      upVotes: game.upVotes,
      downVotes: game.downVotes,
      lastFetchedAt: new Date()
    },
    update: {
      placeId: game.placeId,
      name: game.name,
      description: game.description,
      creatorName: game.creatorName,
      creatorType: game.creatorType,
      sourceGroupId: game.sourceGroupId,
      sourceGroupName: game.sourceGroupName,
      robloxUrl: game.robloxUrl,
      iconUrl: game.iconUrl,
      thumbnailUrl: game.thumbnailUrl,
      createdOnRoblox,
      updatedOnRoblox,
      visits,
      playing: game.playing,
      favorites: game.favorites,
      upVotes: game.upVotes,
      downVotes: game.downVotes,
      lastFetchedAt: new Date()
    }
  });
  const latestSnapshot = await db.snapshot.findFirst({ where: { gameId: saved.id }, orderBy: { recordedAt: "desc" } });
  const snapshotIsDue = !latestSnapshot || Date.now() - latestSnapshot.recordedAt.getTime() >= 30 * 60 * 1000;
  if (snapshotIsDue) {
    await db.snapshot.create({
      data: {
        gameId: saved.id,
        visits,
        playing: game.playing,
        favorites: game.favorites,
        upVotes: game.upVotes,
        downVotes: game.downVotes
      }
    });
  }
  return saved;
}
