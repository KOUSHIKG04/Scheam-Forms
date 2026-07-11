import express from "express";
import cors from "cors";
import * as trpcExpress from "@trpc/server/adapters/express";
import { generateOpenApiDocument, createOpenApiExpressMiddleware } from "trpc-to-openapi";
import { apiReference } from "@scalar/express-api-reference";
import { serverRouter, createContext } from "@repo/trpc/server";
import {
  completeGoogleOAuth,
  endSession,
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

app.get("/auth/google/callback", async (req, res) => {
  const code = typeof req.query.code === "string" ? req.query.code : undefined;
  const providerError = typeof req.query.error === "string" ? req.query.error : undefined;

  if (!code || providerError) {
    const reason = providerError ?? "missing_code";
    return res.redirect(`${env.WEB_URL}/?authError=${encodeURIComponent(reason)}`);
  }

  try {
    const session = await completeGoogleOAuth(code);
    res.cookie(SESSION_COOKIE, session.token, {
      httpOnly: true,
      secure: env.NODE_ENV === "prod",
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
    secure: env.NODE_ENV === "prod",
    sameSite: "lax",
    path: "/",
  });
  return res.status(204).send();
});

app.get("/", (req, res) => {
  return res.json({ message: "Schema Forms is up and running..." });
});

app.get("/health", (req, res) => {
  return res.json({ message: "Schema Forms server is healthy", healthy: true });
});

logger.debug(`openapi.json: ${env.BASE_URL}/openapi.json`);
app.get("/openapi.json", (req, res) => {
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
