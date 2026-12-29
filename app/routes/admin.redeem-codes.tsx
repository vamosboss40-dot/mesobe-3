import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { walletApi } from "@/lib/wallet";

interface RedeemCode {
  code: string;
  amountMesobe: number;
  maxRedemptions: number;
  redeemedCount: number;
  createdAt: number;
}

export function meta() {
  return [
    { title: "Redeem codes · Mesobe Earn" },
    { name: "description", content: "Create MESOBE redeem codes" },
  ];
}

export default function AdminRedeemCodesRoute() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [maxRedemptions, setMaxRedemptions] = useState("1");
  const [message, setMessage] = useState("");

  const list = useQuery({
    queryKey: ["admin-redeem-codes"],
    queryFn: () => walletApi<{ codes: RedeemCode[] }>("admin/redeem-codes"),
    retry: false,
  });

  const create = useMutation({
    mutationFn: () =>
      walletApi<{ code: RedeemCode }>("admin/redeem-codes", {
        body: { code, amountMesobe: Number(amount), maxRedemptions: Number(maxRedemptions) },
      }),
    onSuccess: (result) => {
      setMessage(`Code ${result.code.code} created.`);
      setCode("");
      setAmount("");
      setMaxRedemptions("1");
      void queryClient.invalidateQueries({ queryKey: ["admin-redeem-codes"] });
    },
    onError: (error: Error) => setMessage(error.message),
  });

  return (
    <main className="mesobe-app">
      <div className="app-shell">
        <div className="content">
          <h1>Redeem codes</h1>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setMessage("");
              create.mutate();
            }}
          >
            <input value={code} onChange={(event) => setCode(event.target.value)} placeholder="Code (e.g. MESO2026)" aria-label="Code" required />
            <input value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="MESOBE per redeem" aria-label="MESOBE per redeem" inputMode="numeric" required />
            <input value={maxRedemptions} onChange={(event) => setMaxRedemptions(event.target.value)} placeholder="Total uses" aria-label="Total uses" inputMode="numeric" required />
            <button type="submit" disabled={create.isPending}>Create code</button>
          </form>
          {message && <p role="status">{message}</p>}
          {list.isError && <p>{(list.error as Error).message}</p>}
          {list.data?.codes.length === 0 && <p>No codes yet.</p>}
          {list.data?.codes.map((item) => (
            <section key={item.code} className="card">
              <p>{item.code} · {item.amountMesobe} MESOBE</p>
              <p>Used {item.redeemedCount} / {item.maxRedemptions}</p>
              <p>{new Date(item.createdAt).toLocaleString()}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
