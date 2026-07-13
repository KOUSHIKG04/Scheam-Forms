import { createHash, randomBytes } from "node:crypto";
import { and, db, eq, gt } from "@repo/database";
import { authSessionsTable, usersTable } from "@repo/database/schema";

export const SESSION_COOKIE = "schemaforms_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

const TRANSIENT_DATABASE_CODES = new Set([
  "08000",
  "08001",
  "08003",
  "08006",
  "53300",
  "57P01",
  "57P02",
  "57P03",
]);

function isTransientDatabaseError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const candidate = error as { code?: unknown; message?: unknown; cause?: unknown };
  if (typeof candidate.code === "string" && TRANSIENT_DATABASE_CODES.has(candidate.code)) {
    return true;
  }

  if (
    typeof candidate.message === "string" &&
    /connection terminated|econnreset|enotfound|timeout|socket hang up/i.test(candidate.message)
  ) {
    return true;
  }

  return candidate.cause !== undefined && isTransientDatabaseError(candidate.cause);
}

async function findSessionUser(token: string) {
  const [row] = await db
    .select({
      id: usersTable.id,
      fullName: usersTable.fullName,
      email: usersTable.email,
      profileImageUrl: usersTable.profileImageUrl,
    })
    .from(authSessionsTable)
    .innerJoin(usersTable, eq(authSessionsTable.userId, usersTable.id))
    .where(
      and(
        eq(authSessionsTable.tokenHash, hashSessionToken(token)),
        gt(authSessionsTable.expiresAt, new Date()),
      ),
    )
    .limit(1);

  return row ?? null;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  await db.insert(authSessionsTable).values({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  return { token, expiresAt };
}

export async function getUserFromSessionToken(token?: string) {
  if (!token) return null;

  try {
    return await findSessionUser(token);
  } catch (error) {
    if (!isTransientDatabaseError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 150));
    return findSessionUser(token);
  }
}

export async function deleteSession(token?: string) {
  if (!token) return;
  await db
    .delete(authSessionsTable)
    .where(eq(authSessionsTable.tokenHash, hashSessionToken(token)));
}
