import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var portfolioPrisma: PrismaClient | undefined;
}

export function getDb() {
  if (!process.env.DATABASE_URL) return null;
  if (!global.portfolioPrisma) {
    global.portfolioPrisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
    });
  }
  return global.portfolioPrisma;
}
