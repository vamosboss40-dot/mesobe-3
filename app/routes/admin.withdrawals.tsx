import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  formatCents,
  walletApi,
  WITHDRAWAL_STATUS_LABELS,
  type WithdrawalRequest,
  type WithdrawalStatus,
} from "@/lib/wallet";

const TABS: WithdrawalStatus[] = ["pending", "completed", "rejected"];

export function meta() {
  return [
    { title: "Withdrawal review · Mesobe Earn" },
    { name: "description", content: "Review and pay out wallet withdrawals" },
  ];
}

export default function AdminWithdrawalsRoute() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<WithdrawalStatus>("pending");
  const [message, setMessage] = useState("");

  const list = useQuery({
    queryKey: ["admin-withdrawals", status],
    queryFn: () =>
      walletApi<{ withdrawals: WithdrawalRequest[] }>(`admin/withdrawals?status=${status}`),
    retry: false,
  });

  const review = useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: "complete" | "reject"; note?: string }) =>
      walletApi(`admin/withdrawals/${id}/${action}`, {
        body: action === "reject" ? { note } : {},
      }),
    onSuccess: (_result, variables) => {
      setMessage(
        variables.action === "complete"
          ? "Withdrawal marked as paid."
          : "Withdrawal rejected and refunded.",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin-withdrawals"] });
    },
    onError: (error: Error) => setMessage(error.message),
  });

  return (
    <main className="mesobe-app">
      <div className="app-shell">
        <div className="content">
          <h1>Withdrawals</h1>
          <div>
            {TABS.map((tab) => (
              <button
                key={tab}
                className={tab === status ? "primary-button" : undefined}
                onClick={() => {
                  setMessage("");
                  setStatus(tab);
                }}
              >
                {WITHDRAWAL_STATUS_LABELS[tab]}
              </button>
            ))}
          </div>
          {list.isError && <p>{(list.error as Error).message}</p>}
          {message && <p role="status">{message}</p>}
          {list.data?.withdrawals.length === 0 && <p>No withdrawals here.</p>}
          {list.data?.withdrawals.map((withdrawal) => (
            <WithdrawalRow
              key={withdrawal.id}
              withdrawal={withdrawal}
              busy={review.isPending}
              onComplete={() => review.mutate({ id: withdrawal.id, action: "complete" })}
              onReject={(note) => review.mutate({ id: withdrawal.id, action: "reject", note })}
            />
          ))}
        </div>
      </div>
    </main>
  );
}

function WithdrawalRow({
  withdrawal,
  busy,
  onComplete,
  onReject,
}: {
  withdrawal: WithdrawalRequest;
  busy: boolean;
  onComplete: () => void;
  onReject: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const pending = withdrawal.status === "pending";
  return (
    <section className="card">
      <p>
        {withdrawal.currency} {formatCents(withdrawal.amountCents)} · {withdrawal.method}
      </p>
      <p>To: {withdrawal.destination}</p>
      <p>User {withdrawal.telegramId} · {new Date(withdrawal.createdAt).toLocaleString()}</p>
      {withdrawal.adminNote && <p>Note: {withdrawal.adminNote}</p>}
      {pending && (
        <>
          <button disabled={busy} onClick={onComplete}>Mark as paid</button>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Reason for rejection"
            maxLength={300}
          />
          <button disabled={busy || note.trim() === ""} onClick={() => onReject(note.trim())}>
            Reject &amp; refund
          </button>
        </>
      )}
    </section>
  );
}
