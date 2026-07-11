import type { ServerRouter } from "@repo/trpc/client";
import { createTRPCProxyClient } from "@repo/trpc/client";
import { headers } from "next/headers";
import { createTRPCHttpBatchClientClient } from "~/trpc/create-client";

const forwardedHeaders = async (): Promise<Record<string, string>> => {
  const requestHeaders = await headers();
  const cookie = requestHeaders.get("cookie");
  return cookie ? { cookie } : {};
};

export const api = createTRPCProxyClient<ServerRouter>({
  links: [createTRPCHttpBatchClientClient({ headers: forwardedHeaders })],
});

export const apiStreaming = createTRPCProxyClient<ServerRouter>({
  links: [createTRPCHttpBatchClientClient({ enableStreaming: true, headers: forwardedHeaders })],
});
