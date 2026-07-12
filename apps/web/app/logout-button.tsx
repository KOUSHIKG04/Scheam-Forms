"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOutIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { env } from "~/env.js";

function getLogoutUrl() {
  const apiUrl = env.NEXT_PUBLIC_API_URL;
  if (!apiUrl || apiUrl.startsWith("/")) return "/auth/logout";
  return new URL("/auth/logout", apiUrl).toString();
}

export function LogoutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const logout = async () => {
    setIsPending(true);
    try {
      await fetch(getLogoutUrl(), { method: "POST", credentials: "include" });
      router.refresh();
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={logout} disabled={isPending}>
      <LogOutIcon />
      {isPending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
