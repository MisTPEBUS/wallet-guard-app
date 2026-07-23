import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";

import { authConfig } from "@/server/auth/auth.config";
import { prisma } from "@/server/db/prisma";
import { seedDefaultCategories } from "@/server/db/default-categories";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },

  debug: process.env.NODE_ENV === "development",
  callbacks: {
    ...authConfig.callbacks,
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;
      await seedDefaultCategories(user.id);
    },
  },
});
