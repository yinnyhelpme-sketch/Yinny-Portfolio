import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { discoverRobloxUrl, serializeGame } from "@/lib/roblox";
import { persistGameSnapshot } from "@/lib/store";

function isAdmin(request: NextRequest) {
  const expected = process.env.PORTFOLIO_ADMIN_TOKEN;
  const provided = request.headers.get("x-admin-token");
  return Boolean(expected && provided && provided === expected);
}

export async function GET() {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Persistent storage is not configured." }, { status: 503 });
  const games = await db.game.findMany({ include: { snapshots: { orderBy: { recordedAt: "desc" }, take: 30 } }, orderBy: { name: "asc" } });
  return NextResponse.json({ games: games.map(serializeGame) });
}

export async function POST(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: "Admin access denied. Check your portfolio admin token." }, { status: 401 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Add DATABASE_URL and run the database setup before saving games." }, { status: 503 });
  try {
    const { url } = await request.json();
    if (typeof url !== "string" || !url.trim()) return NextResponse.json({ error: "A Roblox URL is required." }, { status: 400 });
    const discovered = await discoverRobloxUrl(url.trim());
    if (!discovered.games.length) return NextResponse.json({ error: "No public experiences were found at that URL." }, { status: 404 });
    const saved = await Promise.all(discovered.games.map((game) => persistGameSnapshot(game)));
    return NextResponse.json({ added: saved.length, kind: discovered.kind, games: saved.map((game) => serializeGame(game)) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not add that Roblox URL." }, { status: 400 });
  }
}
