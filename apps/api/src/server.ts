import express from "express";
import cors from "cors";
import * as trpcExpress from "@trpc/server/adapters/express";
import { generateOpenApiDocument, createOpenApiExpressMiddleware } from "trpc-to-openapi";
import { apiReference } from "@scalar/express-api-reference";
import { serverRouter, createContext } from "@repo/trpc/server";
import {
  beginGoogleOAuth,
  completeGoogleOAuth,
  endSession,
  isValidOAuthState,
  OAUTH_STATE_COOKIE,
  readOAuthStateCookie,
  readSessionCookie,
  SESSION_COOKIE,
} from "@repo/trpc/server/auth-http";
import { logger } from "@repo/logger";
import { env } from "./env";

export const app = express();

const openApiDocument = generateOpenApiDocument(serverRouter, {
  title: "Schema Forms",
  version: "1.0.0",
  baseUrl: env.BASE_URL.concat("/api"),
});

app.use(
  cors({
    origin: env.WEB_URL,
    credentials: true,
  }),
);

app.use(express.json());

app.get("/auth/google", (_req, res) => {
  const { state, authUrl } = beginGoogleOAuth();
  res.cookie(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/auth/google/callback",
  });
  return res.redirect(authUrl);
});

app.get("/auth/google/callback", async (req, res) => {
  const code = typeof req.query.code === "string" ? req.query.code : undefined;
  const state = typeof req.query.state === "string" ? req.query.state : undefined;
  const providerError = typeof req.query.error === "string" ? req.query.error : undefined;
  const expectedState = readOAuthStateCookie(req.headers.cookie);

  res.clearCookie(OAUTH_STATE_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth/google/callback",
  });

  if (!isValidOAuthState(expectedState, state) || !code || providerError) {
    const reason = providerError ?? (!code ? "missing_code" : "invalid_state");
    return res.redirect(`${env.WEB_URL}/?authError=${encodeURIComponent(reason)}`);
  }

  try {
    const session = await completeGoogleOAuth(code);
    res.cookie(SESSION_COOKIE, session.token, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      expires: session.expiresAt,
      path: "/",
    });
    return res.redirect(env.WEB_URL);
  } catch (error) {
    logger.error("Google authentication failed", { error });
    return res.redirect(`${env.WEB_URL}/?authError=authentication_failed`);
  }
});

app.post("/auth/logout", async (req, res) => {
  await endSession(readSessionCookie(req.headers.cookie));
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return res.status(204).send();
});

app.get("/", (_req, res) => {
  return res.json({ message: "Schema Forms is up and running..." });
});

app.get("/health", (_req, res) => {
  return res.json({ message: "Schema Forms server is healthy", healthy: true });
});

logger.debug(`openapi.json: ${env.BASE_URL}/openapi.json`);
app.get("/openapi.json", (_req, res) => {
  return res.json(openApiDocument);
});

logger.debug(`docs: ${env.BASE_URL}/docs`);
app.use("/docs", apiReference({ url: "/openapi.json" }));

app.use(
  "/api",
  createOpenApiExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

app.use(
  "/trpc",
  trpcExpress.createExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

export default app;
