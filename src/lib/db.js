import { PrismaClient } from "@prisma/client";
import { databaseUrl } from "./database-url.mjs";

// Development reloads modules often; one client is kept so connections don't pile up.
export const prisma = globalThis.prisma ?? new PrismaClient({ datasourceUrl: databaseUrl() });
if (process.env.NODE_ENV !== "production") globalThis.prisma = prisma;

export const isId = (value) => typeof value === "string" && /^[0-9a-f]{24}$/.test(value);
