import NextAuth, { CredentialsSignin } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { prisma } from "@/lib/db";
import { clientKey } from "@/lib/rate-limit";
import { verifyCredentials } from "@/lib/accounts";

class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        loginId: { label: "Login ID", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.loginId || !credentials.password) {
          return null;
        }
        const result = await verifyCredentials(
          String(credentials.loginId),
          String(credentials.password),
          clientKey(request),
        );
        if (result === "rate_limited") throw new RateLimitedError();
        if (!result) return null;

        return { id: result.id, name: result.displayName, sessionVersion: result.sessionVersion };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.sessionVersion = user.sessionVersion;
        return token;
      }
      // パスワードの再設定より前のログインは無効にする（006 FR-014）
      const current = token.userId
        ? await prisma.user.findUnique({
            where: { id: token.userId },
            select: { sessionVersion: true, deletedAt: true },
          })
        : null;
      if (!current || current.deletedAt || current.sessionVersion !== (token.sessionVersion ?? 0)) {
        return null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
});
