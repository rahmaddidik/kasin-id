import { cookies } from "next/headers";
import { connection } from "next/server";
import { type AuthOptions, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import {
  demoAuthEnabled,
  getSignedInPath,
  googleAuthConfig,
  INVITATION_COOKIE,
} from "@/constants/auth";
import { env } from "@/constants/env";
import { PATH } from "@/constants/paths";
import { DEMO_ACCESS_TOKEN, DEMO_USER } from "@/data/demo.mock";
import { getDatabase } from "@/lib/db";
import { isGoogleEmailAllowed } from "@/lib/googleAccess";
import { provisionGoogleAccount, selectHousehold } from "@/lib/googleAccount";
import { verifyInvitationLink } from "@/lib/invitationLinks";
import { readInvitation } from "@/lib/invitationsLedger";
import { LedgerError } from "@/lib/ledgerErrors";
import {
  googleProfileSchema,
  householdSelectionSchema,
} from "@/schemas/auth.schema";

const providers: AuthOptions["providers"] = [];

if (googleAuthConfig) {
  providers.push(
    GoogleProvider({
      ...googleAuthConfig,
      authorization: { params: { prompt: "select_account" } },
    }),
  );
}

if (demoAuthEnabled) {
  providers.push(
    CredentialsProvider({
      id: "demo",
      name: "Demo lokal",
      credentials: {},
      authorize: async () => ({
        id: String(DEMO_USER.id),
        name: DEMO_USER.fullname,
        email: DEMO_USER.email,
      }),
    }),
  );
}

export const authOptions: AuthOptions = {
  providers,
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === "google") {
        if (!env.authSecret) return false;
        const parsed = googleProfileSchema.safeParse(profile);
        if (!parsed.success) return false;
        const cookieStore = await cookies();
        const invitationToken = cookieStore.get(INVITATION_COOKIE)?.value;
        let hasValidInvitation = false;
        if (invitationToken) {
          try {
            const link = verifyInvitationLink(invitationToken, env.authSecret);
            const invitation = await readInvitation(getDatabase(), link);
            if (
              invitation.recipient_email.toLowerCase() !==
              parsed.data.email.toLowerCase()
            ) {
              cookieStore.delete(INVITATION_COOKIE);
              return `/invite?token=${encodeURIComponent(invitationToken)}&error=email-mismatch`;
            }
            hasValidInvitation = true;
          } catch (error) {
            if (error instanceof LedgerError) {
              cookieStore.delete(INVITATION_COOKIE);
              return "/invite?error=expired";
            }
            return false;
          }
        }
        return await isGoogleEmailAllowed(
          getDatabase(),
          { subject: parsed.data.sub, email: parsed.data.email },
          { hasValidInvitation },
        );
      }
      return account?.provider === "demo" && demoAuthEnabled;
    },
    async jwt({ token, account, profile, trigger, session }) {
      if (account?.provider === "google") {
        const googleProfile = googleProfileSchema.parse(profile);
        const fullname = Array.from(
          googleProfile.name?.trim() || "Pengguna Kasin.ID",
        )
          .slice(0, 120)
          .join("");
        const cookieStore = await cookies();
        const invitationToken = cookieStore.get(INVITATION_COOKIE)?.value;
        if (invitationToken) cookieStore.delete(INVITATION_COOKIE);
        const invitation = invitationToken
          ? verifyInvitationLink(invitationToken, env.authSecret)
          : undefined;
        const kasinAccount = await provisionGoogleAccount(
          getDatabase(),
          {
            subject: googleProfile.sub,
            email: googleProfile.email,
            fullname,
          },
          invitation,
        );

        return {
          sub: kasinAccount.userId,
          name: fullname,
          email: googleProfile.email,
          picture: token.picture,
          authProvider: "google",
          activeHouseholdId: kasinAccount.householdId ?? undefined,
        };
      }

      if (account?.provider === "demo" && demoAuthEnabled) {
        return {
          ...token,
          authProvider: "demo",
          accessToken: DEMO_ACCESS_TOKEN,
        };
      }
      if (
        trigger === "update" &&
        token.authProvider === "google" &&
        token.sub
      ) {
        const parsed = householdSelectionSchema.safeParse(session);
        if (parsed.success) {
          try {
            token.activeHouseholdId = await selectHousehold(
              getDatabase(),
              token.sub,
              parsed.data.householdSelection,
            );
          } catch {
            return token;
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.sub || !getSignedInPath(token.authProvider, token.sub)) {
        session.user = undefined;
        return session;
      }

      session.user = {
        id: token.sub,
        name: token.name,
        email: token.email,
        image: token.picture,
      };
      session.authProvider = token.authProvider;
      session.activeHouseholdId = token.activeHouseholdId;
      if (token.authProvider === "demo")
        session.accessToken = token.accessToken;
      return session;
    },
  },
  secret: env.authSecret,
  session: {
    strategy: "jwt",
    maxAge: 12 * 60 * 60,
  },
  pages: {
    signIn: PATH.login,
    error: PATH.login,
  },
  cookies: {
    sessionToken: {
      name: env.isProduction
        ? "__Secure-next-auth.session-token"
        : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: env.isProduction,
      },
    },
  },
};

export async function getSessionServer() {
  await connection();
  return await getServerSession(authOptions);
}
