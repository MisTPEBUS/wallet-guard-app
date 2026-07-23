import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Line from "next-auth/providers/line";

export const authConfig = {
  providers: [Google, Line],
  callbacks: {
    authorized({ auth, request }) {
      if (request.nextUrl.pathname === "/") {
        return true;
      }

      return Boolean(auth?.user);
    },
  },
} satisfies NextAuthConfig;
