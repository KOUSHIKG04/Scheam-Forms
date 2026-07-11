import { db } from "@repo/database";
import { usersTable } from "@repo/database/schema";
import { env } from "../env";
import { googleOAuth2Client } from "../clients/google-oauth";
import { GetAuthenticationMethodOutputSchema } from "./model";

class UserService {
  public async getAuthenticationMethods(): Promise<
    ReadonlyArray<GetAuthenticationMethodOutputSchema>
  > {
    const supportedAuthenticationProviders: GetAuthenticationMethodOutputSchema[] = [];

    const isGoogleConfigured = !!(env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET);

    if (isGoogleConfigured) {
      const url = new URL("/auth/google", env.GOOGLE_OAUTH_REDIRECT_URI).toString();
      supportedAuthenticationProviders.push({
        provider: "GOOGLE_OAUTH",
        displayName: "Google",
        displayText: "Signin with Google",
        authUrl: url,
      });
    }

    return supportedAuthenticationProviders;
  }

  public getGoogleAuthorizationUrl(state: string) {
    return googleOAuth2Client.generateAuthUrl({
      scope: ["openid", "email", "profile"],
      state,
    });
  }

  public async authenticateWithGoogle(code: string) {
    const { tokens } = await googleOAuth2Client.getToken(code);

    if (!tokens.id_token) {
      throw new Error("Google did not return an ID token");
    }

    const ticket = await googleOAuth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_OAUTH_CLIENT_ID,
    });
    const profile = ticket.getPayload();

    if (!profile?.email || !profile.email_verified) {
      throw new Error("A verified Google email is required");
    }

    const fullName = profile.name?.trim() || profile.email.split("@")[0] || "SchemaForms user";
    const [user] = await db
      .insert(usersTable)
      .values({
        email: profile.email,
        emailVerified: true,
        fullName,
        profileImageUrl: profile.picture,
      })
      .onConflictDoUpdate({
        target: usersTable.email,
        set: {
          emailVerified: true,
          fullName,
          profileImageUrl: profile.picture,
          updatedAt: new Date(),
        },
      })
      .returning({ id: usersTable.id });

    if (!user) {
      throw new Error("Failed to create the authenticated user");
    }

    return user;
  }
}

export default UserService;
