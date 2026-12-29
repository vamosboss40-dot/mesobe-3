import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  socialApi,
  type CampaignStatus,
  type OwnedCampaign,
} from "@/lib/social";
import { CHANNEL_JOIN_REWARD_MESOBE } from "../../../shared/economics";

const STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: "Not funded",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  cancelled: "Cancelled",
  flagged: "Flagged by reports",
};

export function ChannelCampaigns({ onMessage }: { onMessage: (text: string) => void }) {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<"channel" | "bot">("channel");
  const [chat, setChat] = useState("");
  const [targetJoins, setTargetJoins] = useState(100);

  const mine = useQuery({
    queryKey: ["social-mine"],
    queryFn: () =>
      socialApi<{ feePercent: number; campaigns: OwnedCampaign[] }>("mine"),
    retry: false,
  });
  const feePercent = mine.data?.feePercent ?? 0;
  const escrow = CHANNEL_JOIN_REWARD_MESOBE * targetJoins;
  const fee = Math.floor((escrow * feePercent) / 100);

  const act = useMutation({
    mutationFn: ({ path, body }: { path: string; body?: unknown }) =>
      socialApi<unknown>(path, body ?? {}),
    onSuccess: (_result, variables) => {
      onMessage(successMessage(variables.path));
      void queryClient.invalidateQueries({ queryKey: ["social-mine"] });
      void queryClient.invalidateQueries({ queryKey: ["mesobe-status"] });
    },
    onError: (error: Error) => onMessage(error.message),
  });

  const create = useMutation({
    mutationFn: () =>
      socialApi<unknown>("campaigns", { kind, chat, targetJoins }),
    onSuccess: () => {
      onMessage("Task created. Fund the escrow to activate it.");
      setChat("");
      void queryClient.invalidateQueries({ queryKey: ["social-mine"] });
    },
    onError: (error: Error) => onMessage(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  return (
    <>
      <section className="task-list">
        <div className="task-list-heading"><h3>Create a task</h3></div>
        <form onSubmit={submit} className="task-card" style={{ flexDirection: "column", alignItems: "stretch" }}>
          <label>
            Task type
            <select value={kind} onChange={(event) => setKind(event.target.value as "channel" | "bot")}>
              <option value="channel">Join a channel</option>
              <option value="bot">Start a bot</option>
            </select>
          </label>
          {kind === "channel" ? (
            <p>
              Add the bot as an admin of your channel first. You must also be an
              admin or creator of it.
            </p>
          ) : (
            <p>Users open your bot and press Start. We cannot verify this, so it is self-reported.</p>
          )}
          <label>
            {kind === "channel" ? "Channel @username or chat ID" : "Bot @username"}
            <input value={chat} onChange={(event) => setChat(event.target.value)} placeholder={kind === "channel" ? "@yourchannel" : "@yourbot"} required />
          </label>
          <p>Reward per join: {CHANNEL_JOIN_REWARD_MESOBE} MESOBE (about 0.5 ETB)</p>
          <label>
            Target joins
            <input type="number" min={1} max={10000} value={targetJoins} onChange={(event) => setTargetJoins(Number(event.target.value))} required />
          </label>
          <p>
            Escrow {escrow} MESOBE + platform fee {feePercent}% ({fee} MESOBE) =
            <b> {escrow + fee} MESOBE</b> taken from your wallet when you fund.
          </p>
          <p>
            Need more MESOBE? <Link to="/profile">Top up and swap</Link> first.
          </p>
          <button type="submit" className="task-start" disabled={create.isPending}>
            {create.isPending ? "Checking…" : kind === "channel" ? "Verify channel" : "Create bot task"}
          </button>
        </form>
      </section>

      <section className="task-list" aria-live="polite">
        <div className="task-list-heading"><h3>Your tasks</h3></div>
        {mine.isError && <div className="task-empty">Open this app from Telegram to manage tasks.</div>}
        {mine.data?.campaigns.length === 0 && <div className="task-empty">No tasks yet</div>}
        {mine.data?.campaigns.map((campaign) => (
          <article className="task-card" key={campaign.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
            <h4>{campaign.chatTitle}</h4>
            <p>
              {STATUS_LABELS[campaign.status]} · {campaign.completedCount}/{campaign.targetJoins} joins · +{campaign.rewardPerJoin} each
            </p>
            <p>Escrow left: {campaign.escrowRemaining} MESOBE</p>
            <div>
              {campaign.status === "draft" && (
                <button className="task-start" onClick={() => act.mutate({ path: `campaigns/${campaign.id}/fund` })}>
                  Fund escrow
                </button>
              )}
              {campaign.status === "active" && (
                <button className="task-start" onClick={() => act.mutate({ path: `campaigns/${campaign.id}/status`, body: { action: "pause" } })}>Pause</button>
              )}
              {campaign.status === "paused" && (
                <button className="task-start" onClick={() => act.mutate({ path: `campaigns/${campaign.id}/status`, body: { action: "resume" } })}>Resume</button>
              )}
              {["draft", "active", "paused"].includes(campaign.status) && (
                <button className="task-start" onClick={() => act.mutate({ path: `campaigns/${campaign.id}/status`, body: { action: "cancel" } })}>Cancel</button>
              )}
              {["completed", "cancelled"].includes(campaign.status) && campaign.escrowRemaining > 0 && (
                <button className="task-start" onClick={() => act.mutate({ path: `campaigns/${campaign.id}/refund` })}>
                  Claim refund {campaign.escrowRemaining}
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function successMessage(path: string) {
  if (path.endsWith("/fund")) return "Escrow funded. Your task is now active.";
  if (path.endsWith("/refund")) return "Unspent escrow returned to your wallet.";
  return "Task updated.";
}
