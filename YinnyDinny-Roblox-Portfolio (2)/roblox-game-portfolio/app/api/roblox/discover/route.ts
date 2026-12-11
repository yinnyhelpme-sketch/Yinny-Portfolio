import { NextRequest, NextResponse } from "next/server";
import { discoverRobloxUrl } from "@/lib/roblox";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = typeof body.url === "string" ? body.url : "";
    if (!url.trim()) return NextResponse.json({ error: "Add a Roblox URL first." }, { status: 400 });
    const result = await discoverRobloxUrl(url);
    return NextResponse.json({ ...result, count: result.games.length });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not discover this Roblox URL." }, { status: 400 });
  }
}
