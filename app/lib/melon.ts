import { appPath } from "@agent-native/core/client/api-path";
import { useQuery } from "@tanstack/react-query";

import { getTelegramInitData } from "@/lib/adsgram";

import type { MelonStatus } from "../../shared/adsgram";

export async function melonApi<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(appPath(`/api/adsgram/${path}`), {
    method: body ? "POST" : "GET",
    headers: {
      "x-telegram-init-data": await getTelegramInitData(),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error ?? "Something went wrong. Try again.");
  }
  return data as T;
}

export function useMelonStatus() {
  return useQuery({
    queryKey: ["melon-status"],
    queryFn: async () => ({
      ...(await melonApi<MelonStatus>("status")),
      receivedAt: Date.now(),
    }),
    retry: false,
  });
}

export const melonToUsdt = (balance: number) => (balance * 0.01) / 2000;
