import NextAuth, { CredentialsSignin } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { limiters } from "@/lib/rate-limit";
import { normalizeLoginId } from "@/lib/validation/auth";

class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

// IDが存在しない場合も同じだけ時間をかけて、存在が分からないようにする（006 FR-006）
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);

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
      async authorize(credentials) {
        if (!credentials?.loginId || !credentials.password) {
          return null;
        }
        const loginId = normalizeLoginId(String(credentials.loginId)).slice(0, 100);

        // 006 FR-020。画面を通さない直接の呼び出しにも効くように、ここで数える
        if (!limiters.login.take(loginId)) {
          logger.info("user.login.rate_limited", {});
          throw new RateLimitedError();
        }

        const user = await prisma.user.findUnique({ where: { loginId } });
        const isValid = await bcrypt.compare(
          String(credentials.password),
          user?.passwordHash ?? DUMMY_HASH,
        );
        if (!user || user.deletedAt || !isValid) {
          return null;
        }

        limiters.login.reset(loginId);
        return { id: user.id, name: user.displayName, sessionVersion: user.sessionVersion };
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
