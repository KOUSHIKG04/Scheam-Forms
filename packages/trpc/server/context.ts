import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { getUserFromSessionToken, SESSION_COOKIE } from "@repo/services/auth/session";

function readCookie(cookieHeader: string | undefined, name: string) {
  const cookies = cookieHeader?.split(";") ?? [];
  for (const cookie of cookies) {
    const [key, ...valueParts] = cookie.trim().split("=");
    if (key === name) return decodeURIComponent(valueParts.join("="));
  }
  return undefined;
}

export async function createContext({ req }: CreateExpressContextOptions) {
  const token = readCookie(req.headers.cookie, SESSION_COOKIE);
  const user = await getUserFromSessionToken(token);
  return { user, sessionToken: token };
}
export type Context = Awaited<ReturnType<typeof createContext>>;
