import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { getUserFromSessionToken } from "@repo/services/auth/session";
import { readSessionCookie } from "./auth-http";

export async function createContext({ req }: CreateExpressContextOptions) {
  const token = readSessionCookie(req.headers.cookie);
  const user = await getUserFromSessionToken(token);
  return { user, sessionToken: token };
}
export type Context = Awaited<ReturnType<typeof createContext>>;
