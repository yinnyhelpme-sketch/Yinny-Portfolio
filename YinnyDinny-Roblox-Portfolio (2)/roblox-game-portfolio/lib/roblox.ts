import { studioGroups } from "@/lib/catalog";

export type RobloxGame = {
  universeId: string;
  placeId: string;
  name: string;
  description: string;
  creatorName: string | null;
  creatorType: string | null;
  sourceGroupId: string | null;
  sourceGroupName: string | null;
  robloxUrl: string;
  iconUrl: string | null;
  thumbnailUrl: string | null;
  createdOnRoblox: string | null;
  updatedOnRoblox: string | null;
  visits: number | null;
  playing: number | null;
  favorites: number | null;
  upVotes: number | null;
  downVotes: number | null;
};

const API_TIMEOUT_MS = 12_000;

async function robloxFetch<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "YinnyDinnyPortfolio/1.0" },
      next: { revalidate: 300 }
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Roblox API ${response.status}: ${detail.slice(0, 180)}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function safeNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

function toDate(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function getRobloxIdFromUrl(input: string) {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Enter a valid Roblox URL.");
  }
  if (url.protocol !== "https:" || !/(^|\.)roblox\.com$/i.test(url.hostname)) {
    throw new Error("Enter a secure https://www.roblox.com URL.");
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "games" && /^\d+$/.test(parts[1] ?? "")) {
    return { kind: "game" as const, id: parts[1] };
  }
  const groupIndex = parts.findIndex((part) => part === "communities" || part === "groups");
  if (groupIndex >= 0 && /^\d+$/.test(parts[groupIndex + 1] ?? "")) {
    return { kind: "group" as const, id: parts[groupIndex + 1] };
  }
  throw new Error("That URL is not a Roblox game or community URL.");
}

async function getUniverseFromPlace(placeId: string): Promise<string> {
  const data = await robloxFetch<{ universeId?: number | string }>(
    `https://apis.roblox.com/universes/v1/places/${placeId}/universe`
  );
  if (!data.universeId) throw new Error(`Could not find a public experience for place ${placeId}.`);
  return String(data.universeId);
}

async function getPublicDetails(universeIds: string[]) {
  if (!universeIds.length) return [];
  const chunks: string[][] = [];
  for (let i = 0; i < universeIds.length; i += 50) chunks.push(universeIds.slice(i, i + 50));
  const results = await Promise.all(chunks.map(async (chunk) => {
    const ids = chunk.join(",");
    const data = await robloxFetch<{ data?: Array<Record<string, unknown>> }>(
      `https://games.roblox.com/v1/games?universeIds=${encodeURIComponent(ids)}`
    );
    return data.data ?? [];
  }));
  return results.flat();
}

async function getImageMap(universeIds: string[]) {
  if (!universeIds.length) return new Map<string, string>();
  const ids = universeIds.join(",");
  const data = await robloxFetch<{ data?: Array<{ targetId: number; imageUrl: string; state?: string }> }>(
    `https://thumbnails.roblox.com/v1/games/icons?universeIds=${encodeURIComponent(ids)}&size=512x512&format=Png&isCircular=false`
  ).catch(() => null);
  return new Map((data?.data ?? []).filter((x) => !!x.imageUrl).map((x) => [String(x.targetId), x.imageUrl]));
}

async function getThumbnailMap(universeIds: string[]) {
  if (!universeIds.length) return new Map<string, string>();
  const ids = universeIds.join(",");
  const data = await robloxFetch<{ data?: Array<{ universeId?: number; targetId?: number; thumbnails?: Array<{ imageUrl: string }>; imageUrl?: string }> }>(
    `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${encodeURIComponent(ids)}&count=1&size=768x432&format=Png&isCircular=false`
  ).catch(() => null);
  const map = new Map<string, string>();
  for (const item of data?.data ?? []) {
    const url = item.thumbnails?.[0]?.imageUrl ?? item.imageUrl;
    const id = item.universeId ?? item.targetId;
    if (url && id != null) map.set(String(id), url);
  }
  return map;
}

export async function resolvePlace(placeId: string, sourceGroupId: string | null = null): Promise<RobloxGame> {
  const universeId = await getUniverseFromPlace(placeId);
  const [details, icons, thumbs] = await Promise.all([
    getPublicDetails([universeId]),
    getImageMap([universeId]),
    getThumbnailMap([universeId])
  ]);
  const game = details[0];
  if (!game) throw new Error("Roblox returned no public information for this experience.");
  const group = studioGroups.find((item) => item.id === sourceGroupId);
  const rootPlaceId = String(game.rootPlaceId ?? placeId);
  return {
    universeId,
    placeId: rootPlaceId,
    name: String(game.name ?? "Untitled Roblox Experience"),
    description: String(game.description ?? ""),
    creatorName: typeof (game.creator as Record<string, unknown> | undefined)?.name === "string" ? String((game.creator as Record<string, unknown>).name) : null,
    creatorType: typeof (game.creator as Record<string, unknown> | undefined)?.type === "string" ? String((game.creator as Record<string, unknown>).type) : null,
    sourceGroupId,
    sourceGroupName: group?.name ?? null,
    robloxUrl: `https://www.roblox.com/games/${rootPlaceId}`,
    iconUrl: icons.get(universeId) ?? null,
    thumbnailUrl: thumbs.get(universeId) ?? null,
    createdOnRoblox: toDate(game.created),
    updatedOnRoblox: toDate(game.updated),
    visits: safeNumber(game.visits),
    playing: safeNumber(game.playing),
    favorites: safeNumber(game.favoritedCount),
    upVotes: safeNumber(game.upVotes),
    downVotes: safeNumber(game.downVotes)
  };
}

export async function discoverGroupGames(groupId: string): Promise<RobloxGame[]> {
  let group = studioGroups.find((item) => item.id === groupId);
  if (!group) {
    const groupInfo = await robloxFetch<{ name?: string }>(`https://groups.roblox.com/v1/groups/${groupId}`);
    group = {
      id: groupId,
      name: groupInfo.name || `Roblox community ${groupId}`,
      url: `https://www.roblox.com/communities/${groupId}`,
      discordUrl: null,
      note: "Imported Roblox community"
    };
  }
  const response = await robloxFetch<{ data?: Array<{ id: number; rootPlace?: { id: number }; name?: string }> }>(
    `https://games.roblox.com/v2/groups/${groupId}/gamesV2?accessFilter=Public&limit=50&sortOrder=Desc`
  );
  const places = (response.data ?? []).filter((entry) => entry.rootPlace?.id);
  const universeIds = places.map((entry) => String(entry.id));
  if (!universeIds.length) return [];
  const [details, icons, thumbs] = await Promise.all([
    getPublicDetails(universeIds), getImageMap(universeIds), getThumbnailMap(universeIds)
  ]);
  const detailMap = new Map(details.map((item) => [String(item.id), item]));
  return Promise.all(places.map(async (entry) => {
    const universeId = String(entry.id);
    const detail = detailMap.get(universeId);
    if (!detail) return null;
    const placeId = String(detail.rootPlaceId ?? entry.rootPlace?.id);
    const creator = detail.creator as Record<string, unknown> | undefined;
    return {
      universeId,
      placeId,
      name: String(detail.name ?? entry.name ?? "Untitled Roblox Experience"),
      description: String(detail.description ?? ""),
      creatorName: typeof creator?.name === "string" ? creator.name : group.name,
      creatorType: typeof creator?.type === "string" ? creator.type : "Group",
      sourceGroupId: groupId,
      sourceGroupName: group.name,
      robloxUrl: `https://www.roblox.com/games/${placeId}`,
      iconUrl: icons.get(universeId) ?? null,
      thumbnailUrl: thumbs.get(universeId) ?? null,
      createdOnRoblox: toDate(detail.created),
      updatedOnRoblox: toDate(detail.updated),
      visits: safeNumber(detail.visits),
      playing: safeNumber(detail.playing),
      favorites: safeNumber(detail.favoritedCount),
      upVotes: safeNumber(detail.upVotes),
      downVotes: safeNumber(detail.downVotes)
    } satisfies RobloxGame;
  })).then((items) => items.filter((item): item is RobloxGame => item !== null));
}

export async function discoverRobloxUrl(input: string): Promise<{ kind: "game" | "group"; games: RobloxGame[] }> {
  const target = getRobloxIdFromUrl(input);
  if (target.kind === "game") return { kind: "game", games: [await resolvePlace(target.id)] };
  return { kind: "group", games: await discoverGroupGames(target.id) };
}

export function serializeGame(game: any) {
  return {
    ...game,
    visits: game.visits == null ? null : Number(game.visits),
    createdAt: game.createdAt instanceof Date ? game.createdAt.toISOString() : game.createdAt,
    updatedAt: game.updatedAt instanceof Date ? game.updatedAt.toISOString() : game.updatedAt,
    lastFetchedAt: game.lastFetchedAt instanceof Date ? game.lastFetchedAt.toISOString() : game.lastFetchedAt,
    createdOnRoblox: game.createdOnRoblox instanceof Date ? game.createdOnRoblox.toISOString() : game.createdOnRoblox,
    updatedOnRoblox: game.updatedOnRoblox instanceof Date ? game.updatedOnRoblox.toISOString() : game.updatedOnRoblox,
    snapshots: game.snapshots?.map((snapshot: any) => ({ ...snapshot, visits: snapshot.visits == null ? null : Number(snapshot.visits) }))
  };
}
