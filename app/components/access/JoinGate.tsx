import { appPath } from "@agent-native/core/client/api-path";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconLock } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

import { getTelegramInitData } from "@/lib/telegram";

interface AccessStatus {
  required: boolean;
  verified: boolean;
  channels: { username: string; url: string }[];
}

async function accessApi<T>(path: "status" | "verify", method: "GET" | "POST"): Promise<T> {
  const response = await fetch(appPath(`/api/access/${path}`), {
    method,
    headers: { "x-telegram-init-data": getTelegramInitData() },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error ?? "Something went wrong. Try again.");
  }
  return data as T;
}

export function JoinGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [missing, setMissing] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const status = useQuery({
    queryKey: ["access-status"],
    queryFn: () => accessApi<AccessStatus>("status", "GET"),
    retry: false,
  });

  const verify = useMutation({
    mutationFn: () => accessApi<{ verified: boolean; missing: string[] }>("verify", "POST"),
    onSuccess: (result) => {
      setMissing(result.missing);
      if (result.verified) {
        setMessage("");
        void queryClient.invalidateQueries({ queryKey: ["access-status"] });
      } else {
        setMessage("Join the channels below, then check again.");
      }
    },
    onError: (error: Error) => setMessage(error.message),
  });

  if (status.isPending) return null;
  if (status.isError || !status.data.required || status.data.verified) {
    return <>{children}</>;
  }

  return (
    <main className="join-gate">
      <div className="join-gate-card">
        <span className="join-gate-icon"><IconLock size={26} /></span>
        <h2>Join to continue</h2>
        <p>Join these channels to unlock Mesobe Earn, then tap check.</p>
        <ul className="join-gate-list">
          {status.data.channels.map((channel) => (
            <li key={channel.username}>
              <a className="task-start" href={channel.url} target="_blank" rel="noopener noreferrer">
                Join @{channel.username}
              </a>
              {missing.includes(channel.username) && <span className="join-gate-missing">Not joined yet</span>}
            </li>
          ))}
        </ul>
        {message && <p className="join-gate-message" aria-live="polite">{message}</p>}
        <button className="camp-submit" onClick={() => verify.mutate()} disabled={verify.isPending}>
          {verify.isPending ? "Checking…" : "I joined, check again"}
        </button>
      </div>
    </main>
  );
}
