import { createHmac, randomUUID } from "node:crypto";
import { db, sql } from "@repo/database";
import { formSubmissionRateLimitsTable } from "@repo/database/schema";
import { TRPCError } from "@trpc/server";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function getSecret() {
  const secret = process.env.SUBMISSION_RATE_LIMIT_SECRET;

  if (!secret) {
    throw new Error("SUBMISSION_RATE_LIMIT_SECRET is not configured");
  }

  return secret;
}

function hashClientIdentifier(clientIp: string) {
  return createHmac("sha256", getSecret()).update(clientIp.trim().toLowerCase()).digest("hex");
}

export async function consumeSubmissionAttempt(formId: string, clientIp: string) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - WINDOW_MS);
  const identifierHash = hashClientIdentifier(clientIp);

  const [result] = await db
    .insert(formSubmissionRateLimitsTable)
    .values({
      formId,
      identifierHash,
      windowStartedAt: now,
      requestCount: 1,
    })
    .onConflictDoUpdate({
      target: [formSubmissionRateLimitsTable.formId, formSubmissionRateLimitsTable.identifierHash],

      set: {
        requestCount: sql<number>`
          case
            when ${formSubmissionRateLimitsTable.windowStartedAt} < ${cutoff}
              then 1
            else ${formSubmissionRateLimitsTable.requestCount} + 1
          end
        `,

        windowStartedAt: sql<Date>`
          case
            when ${formSubmissionRateLimitsTable.windowStartedAt} < ${cutoff}
              then ${now}
            else ${formSubmissionRateLimitsTable.windowStartedAt}
          end
        `,
      },
    })
    .returning({
      requestCount: formSubmissionRateLimitsTable.requestCount,
    });

  if (!result || result.requestCount > MAX_ATTEMPTS) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "Too many submissions. Please wait ten minutes and try again.",
    });
  }
}

export function createDecoyResponseId() {
  return randomUUID();
}
