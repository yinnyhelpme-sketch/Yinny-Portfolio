import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const db = getDb();
  if (!db) return NextResponse.json({ points: [], analytics: [], configured: false });
  const { id } = await context.params;
  const range = request.nextUrl.searchParams.get("range") ?? "30d";
  const days = range === "7d" ? 7 : range === "90d" ? 90 : range === "1y" ? 365 : 30;
  const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const [points, analytics] = await Promise.all([
    db.snapshot.findMany({ where: { gameId: id, recordedAt: { gte: from } }, orderBy: { recordedAt: "asc" } }),
    db.metricPoint.findMany({ where: { gameId: id, time: { gte: from } }, orderBy: { time: "asc" } })
  ]);
  return NextResponse.json({
    configured: true,
    points: points.map((point) => ({ ...point, visits: point.visits == null ? null : Number(point.visits), recordedAt: point.recordedAt.toISOString() })),
    analytics: analytics.map((point) => ({ ...point, time: point.time.toISOString() }))
  });
}
