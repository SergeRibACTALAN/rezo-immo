import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function creerClient(): PrismaClient {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter, log: ["error"] });
}

const global_ = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = global_.prisma ?? creerClient();
if (process.env.NODE_ENV !== "production") global_.prisma = prisma;
