import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Line from "next-auth/providers/line";

export const authConfig = {
  providers: [
    Google({
      clientId: process.env.NEXT_AUTH_GOOGLE_ID,
      clientSecret: process.env.NEXT_AUTH_GOOGLE_SECRET,
    }),
    Line,
  ],
  pages: { signIn: "/sign-in" },
  callbacks: {
    authorized({ auth, request }) {
      if (request.nextUrl.pathname === "/") {
        return true;
      }

      return Boolean(auth?.user);
    },
  },
} satisfies NextAuthConfig;
