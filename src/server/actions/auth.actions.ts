"use server";

import { signIn, signOut } from "@/server/auth/auth";

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  await signIn("google", { redirectTo });
}

export async function signInWithLine(redirectTo: string): Promise<void> {
  await signIn("line", { redirectTo });
}

export async function signOutFromApp(): Promise<void> {
  await signOut({ redirectTo: "/sign-in" });
}
