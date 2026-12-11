"use server";

import { destroySession, verifySession } from "@/lib/admin-auth";
import { redirect } from "next/navigation";

export async function logoutAction() {
  const session = await verifySession();
  if (!session) {
    redirect("/arsadmin");
    return;
  }

  await destroySession();
  redirect("/arsadmin");
}
