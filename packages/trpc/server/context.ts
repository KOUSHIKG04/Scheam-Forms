import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { getUserFromSessionToken } from "@repo/services/auth/session";
import { readSessionCookie } from "./auth-http";

type RequestContextInput = {
  headers: {
    cookie?: string;
  };
  ip?: string;
  socket?: {
    remoteAddress?: string;
  };
};

export async function createRequestContext(req: RequestContextInput) {
  const token = readSessionCookie(req.headers.cookie);
  const user = await getUserFromSessionToken(token);

  return {
    user,
    sessionToken: token,
    clientIp: req.ip ?? req.socket?.remoteAddress ?? "unknown",
  };
}

export async function createContext({ req }: CreateExpressContextOptions) {
  return createRequestContext(req);
}

export type Context = Awaited<ReturnType<typeof createContext>>;
