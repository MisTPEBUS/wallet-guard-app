"use server";

import { signIn } from "@/server/auth/auth";

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  await signIn("google", { redirectTo });
}

export async function signInWithLine(redirectTo: string): Promise<void> {
  await signIn("line", { redirectTo });
}
