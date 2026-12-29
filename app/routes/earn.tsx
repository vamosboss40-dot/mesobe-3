import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  IconCheck,
  IconCircleCheck,
  IconCoin,
  IconHome,
  IconListCheck,
  IconMoon,
  IconPlayerPlay,
  IconUser,
  IconUsers,
  IconX,
} from "@tabler/icons-react";

import { AdminNavLink } from "@/components/AdminNavLink";
import { AdsgramTaskCard } from "@/components/earn/AdsgramTaskCard";
import { showAd } from "@/lib/adsgram";
import { mesobeApi, useMesobeStatus } from "@/lib/mesobe";

import type { AdType, MesobeStatus } from "../../shared/adsgram";

export function meta() {
  return [
    { title: "Watch & Earn · Mesobe Earn V2" },
    { name: "description", content: "Watch ads and collect MESOBE" },
  ];
}

const adOffers = [
  { adType: "reward", name: "Adsgram Rewards" },
  { adType: "int", name: "Adsgram Int" },
] as const;

const missions = [
  { name: "Watch 50 ads", target: 50, reward: "+2000 MESOBE" },
  { name: "Watch 100 ads", target: 100, reward: "+3500 MESOBE" },
  { name: "Invite 200 ads", target: 200, reward: "+10000 MESOBE" },
];

function formatRemaining(ms: number) {
  const total = Math.ceil(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours
    ? `${hours}h ${minutes}m`
    : `${minutes}:${seconds}`;
}

export default function EarnRoute() {
  const [message, setMessage] = useState("");
  const [softLight, setSoftLight] = useState(false);
  const [playing, setPlaying] = useState<AdType | null>(null);
  const [now, setNow] = useState(0);
  // A ref locks synchronously, so a double tap cannot pass before re-render.
  const isAdPlaying = useRef(false);
  const taskSession = useRef<Promise<string | null>>(Promise.resolve(null));
  const { data: status, error, refetch } = useMesobeStatus();

  // Server time, so changing the phone clock does not skip a cooldown.
  const serverNow = status ? status.serverNow + Math.max(0, now - status.receivedAt) : 0;
  const taskWait = status ? status.nextTaskAvailableAt - serverNow : 0;
  const resetTimes = status
    ? [status.nextTaskAvailableAt, status.offers.reward.resetsAt, status.offers.int.resetsAt]
    : [];
  const hasTimer = resetTimes.some((time) => time !== null && time > serverNow);

  useEffect(() => {
    if (!hasTimer) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(timer);
      void refetch();
    };
  }, [hasTimer, refetch]);

  async function confirmReward(adType: AdType, sessionId: string) {
    setMessage("Verifying your reward…");
    if (adType === "task" || adType === "int") {
      await mesobeApi("claim", { adType });
    } else if (status?.debug) {
      await mesobeApi("confirm", { adType });
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const next = await mesobeApi<MesobeStatus>(`status?sessionId=${sessionId}`);
      if (next.sessionStatus === "credited") {
        await refetch();
        setMessage(`+${next.offers[adType].reward} MESOBE added.`);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    await refetch();
    setMessage("Reward not confirmed yet. Check your balance shortly.");
  }

  async function watch(adType: "reward" | "int") {
    if (isAdPlaying.current) return;
    if (!status) {
      setMessage(error?.message ?? "Loading your rewards…");
      return;
    }
    const offer = status.offers[adType];
    if (!offer.blockId) {
      setMessage("This ad is not set up yet.");
      return;
    }

    isAdPlaying.current = true;
    setPlaying(adType);
    let sessionId: string | undefined;
    try {
      ({ sessionId } = await mesobeApi<{ sessionId: string }>("session", { adType }));
      try {
        await showAd(offer.blockId, status.debug);
      } catch {
        await mesobeApi("session", { cancelSessionId: sessionId });
        setMessage("No ad was completed, so no reward. Try again shortly.");
        return;
      }
      await confirmReward(adType, sessionId);
    } catch (failure) {
      setMessage((failure as Error).message);
      await refetch();
    } finally {
      isAdPlaying.current = false;
      setPlaying(null);
    }
  }

  function startTask() {
    if (isAdPlaying.current) return;
    taskSession.current = mesobeApi<{ sessionId: string }>("session", { adType: "task" })
      .then(({ sessionId }) => sessionId)
      .catch((failure: Error) => {
        setMessage(failure.message);
        return null;
      });
  }

  async function rewardTask() {
    try {
      const sessionId = await taskSession.current;
      if (sessionId) await confirmReward("task", sessionId);
    } catch (failure) {
      setMessage((failure as Error).message);
    }
  }

  return (
    <main className={`mesobe-app ${softLight ? "mesobe-soft" : ""}`}>
      <div className="app-shell">
        <header className="top-bar">
          <div className="brand"><span className="brand-fruit">🍉</span><span>Mesobe Earn <b>V2</b></span></div>
          <div className="header-right"><span className="header-label">YOUR REWARDS SPACE</span><button className="moon-toggle" aria-label="Toggle background glow" onClick={() => setSoftLight(!softLight)}><IconMoon size={21} /></button></div>
        </header>
        <div className="lights" aria-hidden="true">{Array.from({ length: 16 }, (_, index) => <span key={index} />)}</div>

        <div className="content earn-content">
          <section className="holiday-banner">
            <span className="holiday-mark" aria-hidden="true">🍉</span>
            <div className="holiday-copy"><span>MESOBE EARN · CHRISTMAS EDITION</span><h1>Merry Christmas!</h1><p>A little joy. A little magic. Lots of MESOBE.</p></div>
            <span className="holiday-tree" aria-hidden="true">🎄</span>
          </section>

          <section className="earn-intro">
            <span className="tasks-eyebrow"><span>🍉</span> MESOBE EARN V2</span>
            <h2>Watch &amp; Earn</h2>
            <p>Watch ads, continue and collect MESOBE</p>
          </section>

          <section className="earn-steps" aria-label="How to earn">
            <div><IconPlayerPlay /><span>1. Watch ads</span></div>
            <div><IconCircleCheck /><span>2. Continue</span></div>
            <div><span className="step-mesobe">🍉</span><span>3. Get MESOBE</span></div>
          </section>

          {error && <p className="ad-unavailable" role="status">{error.message}</p>}

          <section className="ad-offers" aria-label="Ad offers">
            {adOffers.map(({ adType, name }) => {
              const offer = status?.offers[adType];
              const wait = offer?.resetsAt ? offer.resetsAt - serverNow : 0;
              return (
                <article className="ad-offer" key={adType}>
                  <span className="ad-status" aria-hidden="true" />
                  <div className="adsgram-logo" aria-hidden="true">A</div>
                  <div className="ad-offer-info"><h3>{name}</h3><p>{offer?.used ?? 0}/{offer?.cap ?? 25} watched · 12h</p><span className="task-reward"><IconCoin size={17} /> +{offer?.reward ?? "—"}</span></div>
                  <span className="ad-tag">AD</span>
                  <button className="watch-button" disabled={!status || playing !== null || wait > 0} aria-busy={playing === adType} onClick={() => watch(adType)}>
                    {playing === adType ? "Loading…" : wait > 0 ? formatRemaining(wait) : "Watch ads"}
                  </button>
                </article>
              );
            })}
          </section>

          <AdsgramTaskCard
            blockId={status?.offers.task.blockId ?? ""}
            debug={status?.debug ?? false}
            reward={status?.offers.task.reward ?? 0}
            cooldownLabel={taskWait > 0 ? formatRemaining(taskWait) : null}
            disabled={!status || playing !== null}
            notice={status && !status.offers.task.blockId ? "Task ads are not set up yet." : null}
            onStart={startTask}
            onReward={rewardTask}
            onFallback={watch}
          />

          <section className="missions">
            <h3 className="mission-heading"><span />Missions</h3>
            {missions.map(({ name, target, reward }) => (
              <article className="mission-card" key={name}>
                <span className="mission-icon" aria-hidden="true">?</span>
                <div className="mission-info"><h4>{name}</h4><p>{Math.min(status?.totalWatched ?? 0, target)}/{target} ads · <span>{reward}</span></p></div>
                <button className="claim-button" disabled>Claim</button>
                <div className="mission-progress"><span /></div>
              </article>
            ))}
          </section>
        </div>

        <nav className="bottom-nav" aria-label="Main navigation">
          <Link to="/"><IconHome size={23} stroke={1.8} /><span>Home</span></Link>
          <Link to="/tasks"><IconListCheck size={23} stroke={1.8} /><span>Tasks</span></Link>
          <Link to="/earn" className="selected" aria-current="page"><IconPlayerPlay size={23} stroke={1.8} /><span>Earn</span></Link>
          <Link to="/refer"><IconUsers size={23} stroke={1.8} /><span>Refer</span></Link>
          <Link to="/profile"><IconUser size={23} stroke={1.8} /><span>Profile</span></Link>
          <AdminNavLink />
        </nav>
      </div>
      {message && <div className="toast" role="status"><IconCheck size={18} /><span>{message}</span><button aria-label="Dismiss message" onClick={() => setMessage("")}><IconX size={17} /></button></div>}
    </main>
  );
}
