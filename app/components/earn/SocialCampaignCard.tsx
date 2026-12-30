import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { IconCoin } from "@tabler/icons-react";

import { channelLink, socialApi, type SocialCampaign } from "@/lib/social";

const REPORT_REASONS = [
  { value: "spam", label: "Spam" },
  { value: "scam", label: "Scam" },
  { value: "fake_channel", label: "Fake channel" },
  { value: "other", label: "Other" },
] as const;

const BOT_WAIT_SECONDS = 30;

const CLAIM_MESSAGES: Record<string, string> = {
  not_member: "Join the channel first, then tap I joined.",
  already_claimed: "You already got the reward for this channel.",
  unavailable: "This task just ran out of reward.",
};

interface Props {
  campaign: SocialCampaign;
  onMessage: (text: string) => void;
}

export function SocialCampaignCard({ campaign, onMessage }: Props) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState<(typeof REPORT_REASONS)[number]["value"]>("spam");
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const link = channelLink(campaign);

  useEffect(() => {
    if (openedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [openedAt]);

  const waitLeft =
    openedAt === null ? BOT_WAIT_SECONDS : Math.max(0, BOT_WAIT_SECONDS - Math.ceil((now - openedAt) / 1000));
  const botClaimBlocked = campaign.kind === "bot" && waitLeft > 0;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["social-campaigns"] });
    void queryClient.invalidateQueries({ queryKey: ["mesobe-status"] });
  };

  const claim = useMutation({
    mutationFn: () =>
      socialApi<{ credited: boolean; reward?: number; reason?: string }>(
        `campaigns/${campaign.id}/claim`,
        {},
      ),
    onSuccess: (result) => {
      if (result.credited) {
        onMessage(`+${result.reward} MESOBE added after verifying your join.`);
      } else {
        onMessage(CLAIM_MESSAGES[result.reason ?? ""] ?? "Could not verify your join yet.");
      }
      refresh();
    },
    onError: (error: Error) => onMessage(error.message),
  });

  const report = useMutation({
    mutationFn: () => socialApi(`campaigns/${campaign.id}/report`, { reason }),
    onSuccess: () => onMessage("Thanks. We will review this task."),
    onError: (error: Error) => onMessage(error.message),
  });

  const remaining = Math.max(campaign.targetJoins - campaign.completedCount, 0);

  return (
    <article className="task-card">
      <div className="task-brand blue">{campaign.chatTitle.slice(0, 1).toUpperCase()}</div>
      <div className="task-info">
        <h4>{campaign.chatTitle}</h4>
        <span className="task-reward"><IconCoin size={17} /> +{campaign.rewardPerJoin}</span>
        <p>{remaining} of {campaign.targetJoins} joins left</p>
      </div>
      {campaign.claimed ? (
        <button className="task-start" disabled>Done</button>
      ) : (
        <div className="task-actions">
          {link && (
            <a
              className="task-start"
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (campaign.kind !== "bot") return;
                setNow(Date.now());
                setOpenedAt(Date.now());
              }}
            >
              {campaign.kind === "bot" ? "Open bot" : "Join"}
            </a>
          )}
          <button
            className="task-start"
            disabled={claim.isPending || botClaimBlocked}
            onClick={() => claim.mutate()}
          >
            {claim.isPending
              ? "Checking…"
              : campaign.kind === "bot"
                ? openedAt === null
                  ? "Open the bot first"
                  : botClaimBlocked
                    ? `Wait ${waitLeft}s`
                    : "I started"
                : "I joined"}
          </button>
        </div>
      )}
      <div className="task-report">
        <select aria-label="Report reason" value={reason} onChange={(event) => setReason(event.target.value as typeof reason)}>
          {REPORT_REASONS.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
        <button onClick={() => report.mutate()} disabled={report.isPending}>Report</button>
      </div>
    </article>
  );
}
