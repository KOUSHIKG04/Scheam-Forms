import { randomBytes, timingSafeEqual } from "node:crypto";
import { createSession, deleteSession, SESSION_COOKIE } from "@repo/services/auth/session";
import { userService } from "./services/user";

export { SESSION_COOKIE };
export const OAUTH_STATE_COOKIE = "schemaforms_oauth_state";

export function beginGoogleOAuth() {
  const state = randomBytes(32).toString("hex");
  return { state, authUrl: userService.getGoogleAuthorizationUrl(state) };
}

export function isValidOAuthState(expected?: string, actual?: string) {
  if (!expected || !actual) return false;
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  return (
    expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer)
  );
}

export async function completeGoogleOAuth(code: string) {
  const user = await userService.authenticateWithGoogle(code);
  return createSession(user.id);
}

export async function endSession(token?: string) {
  await deleteSession(token);
}

function readCookie(cookieHeader: string | undefined, name: string) {
  const cookies = cookieHeader?.split(";") ?? [];
  for (const cookie of cookies) {
    const [key, ...valueParts] = cookie.trim().split("=");
    if (key === name) return decodeURIComponent(valueParts.join("="));
  }
  return undefined;
}

export function readSessionCookie(cookieHeader: string | undefined) {
  return readCookie(cookieHeader, SESSION_COOKIE);
}

export function readOAuthStateCookie(cookieHeader: string | undefined) {
  return readCookie(cookieHeader, OAUTH_STATE_COOKIE);
}
