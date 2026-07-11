import { createSession, deleteSession, SESSION_COOKIE } from "@repo/services/auth/session";
import { userService } from "./services/user";

export { SESSION_COOKIE };

export async function completeGoogleOAuth(code: string) {
  const user = await userService.authenticateWithGoogle(code);
  return createSession(user.id);
}

export async function endSession(token?: string) {
  await deleteSession(token);
}

export function readSessionCookie(cookieHeader: string | undefined) {
  const cookies = cookieHeader?.split(";") ?? [];
  for (const cookie of cookies) {
    const [key, ...valueParts] = cookie.trim().split("=");
    if (key === SESSION_COOKIE) return decodeURIComponent(valueParts.join("="));
  }
  return undefined;
}
