import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const expected = process.env.PORTFOLIO_ADMIN_TOKEN;
  if (!expected || request.headers.get("x-admin-token") !== expected) {
    return NextResponse.json({ error: "Admin access denied." }, { status: 401 });
  }
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Persistent storage is not configured." }, { status: 503 });
  const { id } = await context.params;
  await db.game.delete({ where: { id } });
  return NextResponse.json({ removed: true });
}
