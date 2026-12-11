"use server";

import { attemptLogin } from "@/lib/admin-auth";
import { redirect } from "next/navigation";

export type LoginState = { error: string };

export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await attemptLogin(email, password);
  if (result.success) redirect("/admin");
  return { error: "Invalid email or password. Please try again." };
}
