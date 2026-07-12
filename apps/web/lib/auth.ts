import "server-only";
import { redirect } from "next/navigation";
import { api } from "~/trpc/server";

export async function requireUser() {
  const user = await api.auth.me.query().catch(() => null);
  if (!user) redirect("/");
  return user;
}
