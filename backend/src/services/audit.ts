import type { Prisma } from "@prisma/client";
import { prisma } from "../config/db";

type Client = Prisma.TransactionClient | typeof prisma;

export function journaliser(
  client: Client,
  type: string,
  options: { auteurId?: string | null; recommandationId?: string | null; detail?: Prisma.InputJsonValue } = {},
) {
  return client.evenement.create({
    data: { type, auteurId: options.auteurId ?? null, recommandationId: options.recommandationId ?? null, detail: options.detail },
  });
}
