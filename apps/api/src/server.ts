import { once } from "node:events";
import express, { type Response } from "express";
import cors from "cors";
import * as trpcExpress from "@trpc/server/adapters/express";
import { TRPCError } from "@trpc/server";
import { generateOpenApiDocument, createOpenApiExpressMiddleware } from "trpc-to-openapi";
import { apiReference } from "@scalar/express-api-reference";
import { serverRouter, createContext, createRequestContext } from "@repo/trpc/server";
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
import { createResponseCsvHeader, createResponseCsvPage, safeCsvFileName } from "./response-export";

export const app = express();

const RESPONSE_EXPORT_PAGE_SIZE = 200;

async function writeResponseChunk(response: Response, chunk: string) {
  if (!chunk || response.destroyed) return;
  if (!response.write(chunk)) {
    await once(response, "drain");
  }
}

app.set("trust proxy", 1);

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

app.use(express.json({ limit: "64kb" }));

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

app.get("/api/forms/:formId/responses/export", async (req, res) => {
  try {
    const context = await createRequestContext(req);
    if (!context.user) {
      return res.status(401).json({ message: "Please sign in" });
    }

    const caller = serverRouter.createCaller(context);
    const formId = req.params.formId;
    if (!formId) {
      return res.status(400).json({ message: "Form ID is required" });
    }

    const [form, firstPage] = await Promise.all([
      caller.forms.getById({ id: formId }),
      caller.responses.exportPage({ formId, pageSize: RESPONSE_EXPORT_PAGE_SIZE }),
    ]);
    const fileName = safeCsvFileName(form.title);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader("Cache-Control", "private, no-store");

    await writeResponseChunk(res, `\uFEFF${createResponseCsvHeader(firstPage.fields)}\r\n`);

    let page = firstPage;
    while (!res.destroyed) {
      const csvPage = createResponseCsvPage(firstPage.fields, page);
      if (csvPage) {
        await writeResponseChunk(res, `${csvPage}\r\n`);
      }

      if (!page.nextCursor) break;
      page = await caller.responses.exportPage({
        formId,
        pageSize: RESPONSE_EXPORT_PAGE_SIZE,
        cursor: page.nextCursor,
      });
    }

    return res.end();
  } catch (error) {
    logger.error("Response export failed", { error, formId: req.params.formId });
    if (res.headersSent) {
      return res.destroy();
    }
    if (error instanceof TRPCError) {
      const status =
        error.code === "NOT_FOUND"
          ? 404
          : error.code === "UNAUTHORIZED"
            ? 401
            : error.code === "FORBIDDEN"
              ? 403
              : error.code === "BAD_REQUEST"
                ? 400
                : 500;
      return res.status(status).json({ message: error.message });
    }
    return res.status(500).json({ message: "Unable to export responses" });
  }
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
    onError({ error, path }) {
      logger.error("tRPC request failed", { error, path });
    },
  }),
);

export default app;
