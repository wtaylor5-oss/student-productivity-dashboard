import { PrismaClient } from "@prisma/client";

// In development, Next.js reloads the server on every file change.
// Without this pattern, you'd create a new DB connection every reload
// and quickly run out of connections. This reuses the same instance.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
