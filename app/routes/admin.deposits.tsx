import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  DEPOSIT_STATUS_LABELS,
  formatCents,
  walletApi,
  type DepositRequest,
  type DepositStatus,
} from "@/lib/wallet";

const TABS: DepositStatus[] = ["pending", "approved", "rejected"];

export function meta() {
  return [
    { title: "Deposit review · Mesobe Earn" },
    { name: "description", content: "Review wallet top-up requests" },
  ];
}

export default function AdminDepositsRoute() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<DepositStatus>("pending");
  const [message, setMessage] = useState("");

  const list = useQuery({
    queryKey: ["admin-deposits", status],
    queryFn: () => walletApi<{ deposits: DepositRequest[] }>(`admin/deposits?status=${status}`),
    retry: false,
  });

  const review = useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: "approve" | "reject"; note?: string }) =>
      walletApi(`admin/deposits/${id}/${action}`, {
        body: action === "reject" ? { note } : {},
      }),
    onSuccess: (_result, variables) => {
      setMessage(variables.action === "approve" ? "Deposit approved and credited." : "Deposit rejected.");
      void queryClient.invalidateQueries({ queryKey: ["admin-deposits"] });
    },
    onError: (error: Error) => setMessage(error.message),
  });

  return (
    <main className="mesobe-app">
      <div className="app-shell">
        <div className="content">
          <h1>Deposits</h1>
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
                {DEPOSIT_STATUS_LABELS[tab]}
              </button>
            ))}
          </div>
          {list.isError && <p>{(list.error as Error).message}</p>}
          {message && <p role="status">{message}</p>}
          {list.data?.deposits.length === 0 && <p>No deposits here.</p>}
          {list.data?.deposits.map((deposit) => (
            <DepositRow
              key={deposit.id}
              deposit={deposit}
              busy={review.isPending}
              onApprove={() => review.mutate({ id: deposit.id, action: "approve" })}
              onReject={(note) => review.mutate({ id: deposit.id, action: "reject", note })}
            />
          ))}
        </div>
      </div>
    </main>
  );
}

function DepositRow({
  deposit,
  busy,
  onApprove,
  onReject,
}: {
  deposit: DepositRequest;
  busy: boolean;
  onApprove: () => void;
  onReject: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const pending = deposit.status === "pending";
  return (
    <section className="card">
      <p>
        {deposit.currency} {formatCents(deposit.amountCents)} · {deposit.method}
      </p>
      <p>User {deposit.telegramId} · Ref {deposit.proofRef}</p>
      <p>{new Date(deposit.createdAt).toLocaleString()}</p>
      {deposit.proofUrl && (
        <p>
          <a href={deposit.proofUrl} target="_blank" rel="noreferrer">Open proof</a>
        </p>
      )}
      {deposit.adminNote && <p>Note: {deposit.adminNote}</p>}
      {pending && (
        <>
          <button disabled={busy} onClick={onApprove}>Approve</button>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Reason for rejection"
            maxLength={300}
          />
          <button disabled={busy || note.trim() === ""} onClick={() => onReject(note.trim())}>
            Reject
          </button>
        </>
      )}
    </section>
  );
}
