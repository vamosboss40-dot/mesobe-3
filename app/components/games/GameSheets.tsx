import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IconGift, IconX } from "@tabler/icons-react";

import { showAd } from "@/lib/adsgram";
import { mesobeApi, useMesobeStatus } from "@/lib/mesobe";
import { walletApi } from "@/lib/wallet";

import type { MesobeStatus } from "../../../shared/adsgram";
import type { GamesStatus } from "../../../shared/games";
import { REFERRAL_QUALIFY_ADS } from "../../../shared/economics";

const SEGMENTS = [
  { label: "100", color: "#6fd34f" },
  { label: "200", color: "#fdc41f" },
  { label: "250", color: "#f63a3f" },
  { label: "500", color: "#1fb1ec" },
  { label: "750", color: "#b388f5" },
  { label: "Try again", color: "#1c2e20" },
];

interface SheetProps {
  open: boolean;
  onClose: () => void;
  notify: (message: string) => void;
}

export function useGamesStatus() {
  return useQuery({
    queryKey: ["games-status"],
    queryFn: () => walletApi<GamesStatus>("games/status"),
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function SpinSheet({ open, onClose, notify }: SheetProps) {
  const queryClient = useQueryClient();
  const games = useGamesStatus().data;
  const status = useMesobeStatus().data;
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [watching, setWatching] = useState(false);

  if (!open) return null;

  const spin = games?.spin;
  const unlockedToday = spin ? spin.unlockViews >= spin.dailyMax * spin.adsPerSpin : false;
  const adsIntoNextSpin = spin ? spin.unlockViews % spin.adsPerSpin : 0;

  async function refreshAll() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["games-status"] }),
      queryClient.invalidateQueries({ queryKey: ["mesobe-status"] }),
    ]);
  }

  async function spinWheel() {
    if (spinning || !spin || spin.spinsAvailable <= 0) return;
    setSpinning(true);
    try {
      const result = await walletApi<{ credited: number }>("games/spin", { method: "POST" });
      setAngle((current) => (Math.floor(current / 360) + 6) * 360);
      await sleep(4200);
      notify(`+${result.credited} MESOBE added.`);
      await refreshAll();
    } catch (failure) {
      notify((failure as Error).message);
    } finally {
      setSpinning(false);
    }
  }

  async function watchUnlockAd() {
    if (watching || !status) return;
    const blockId = status.offers.spin.blockId;
    if (!blockId) {
      notify("Spin ads are not set up yet.");
      return;
    }
    setWatching(true);
    let sessionId: string | undefined;
    try {
      ({ sessionId } = await mesobeApi<{ sessionId: string }>("session", { adType: "spin" }));
      try {
        await showAd(blockId, status.debug);
      } catch {
        await mesobeApi("session", { cancelSessionId: sessionId });
        notify("No ad was completed, so no spin unlocked.");
        return;
      }
      if (status.debug) await mesobeApi("confirm", { adType: "spin" });
      for (let attempt = 0; attempt < 8; attempt++) {
        const next = await mesobeApi<MesobeStatus>(`status?sessionId=${sessionId}`);
        if (next.sessionStatus === "credited") {
          await refreshAll();
          notify("Ad watched. Spin progress updated.");
          return;
        }
        await sleep(2000);
      }
      await refreshAll();
      notify("Ad not confirmed yet. Check again shortly.");
    } catch (failure) {
      notify((failure as Error).message);
    } finally {
      setWatching(false);
    }
  }

  return (
    <div className="wallet-sheet-backdrop" onClick={onClose}>
      <div className="wallet-sheet game-sheet" role="dialog" aria-label="Daily Spin" onClick={(event) => event.stopPropagation()}>
        <div className="wallet-sheet-head">
          <h2>Daily Spin</h2>
          <button aria-label="Close" onClick={onClose}><IconX size={20} /></button>
        </div>

        <div className="spin-stage">
          <span className="spin-pointer" aria-hidden="true" />
          <div
            className="spin-wheel"
            style={{ transform: `rotate(${angle}deg)`, transitionDuration: spinning ? "4s" : "0s" }}
          >
            {SEGMENTS.map((segment, index) => (
              <span
                key={segment.label}
                className="spin-label"
                style={{ transform: `rotate(${index * 60}deg) translateY(-92px) rotate(${-index * 60}deg)` }}
              >
                {segment.label}
              </span>
            ))}
            <span className="spin-hub" aria-hidden="true" />
          </div>
        </div>
        <p className="spin-count">{spin ? `${spin.spinsAvailable} / ${spin.dailyMax} free spins left` : "—"}</p>
        <button className="spin-button" disabled={spinning || !spin || spin.spinsAvailable <= 0} onClick={spinWheel}>
          {spinning ? "Spinning…" : "Spin"}
        </button>

        <div className="unlock-box">
          <p>
            {unlockedToday
              ? "All spins unlocked for today."
              : `Watch ${spin?.adsPerSpin ?? 2} ads for 1 spin · ${adsIntoNextSpin}/${spin?.adsPerSpin ?? 2} watched · no MESOBE reward`}
          </p>
          <button className="primary-button" disabled={unlockedToday || watching || !status} onClick={watchUnlockAd}>
            {watching ? "Loading…" : "Watch ads to unlock"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function BoxSheet({ open, onClose, notify }: SheetProps) {
  const queryClient = useQueryClient();
  const games = useGamesStatus().data;
  const [lastReward, setLastReward] = useState<number | null>(null);
  const [opening, setOpening] = useState(false);

  if (!open) return null;

  const box = games?.box;
  const progress = box ? box.referralsQualified % box.referralsRequired : 0;

  async function openBox() {
    if (opening || !box || box.available <= 0) return;
    setOpening(true);
    try {
      const result = await walletApi<{ credited: number }>("games/box", { method: "POST" });
      setLastReward(result.credited);
      notify(`+${result.credited} MESOBE added.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["games-status"] }),
        queryClient.invalidateQueries({ queryKey: ["mesobe-status"] }),
      ]);
    } catch (failure) {
      notify((failure as Error).message);
    } finally {
      setOpening(false);
    }
  }

  return (
    <div className="wallet-sheet-backdrop" onClick={onClose}>
      <div className="wallet-sheet game-sheet" role="dialog" aria-label="Lucky Box" onClick={(event) => event.stopPropagation()}>
        <div className="wallet-sheet-head">
          <h2>Lucky Box</h2>
          <button aria-label="Close" onClick={onClose}><IconX size={20} /></button>
        </div>

        <div className="box-stage">
          <IconGift size={96} stroke={1.4} />
        </div>
        <p className="box-reward">
          {lastReward !== null
            ? `+${lastReward.toLocaleString("en-US")} MESOBE`
            : box ? `${box.minMesobe}–${box.maxMesobe} MESOBE` : "—"}
        </p>
        <p className="spin-count">
          {box ? `${box.available} boxes available · ${progress}/${box.referralsRequired} referrals toward next box` : "—"}
        </p>
        <p className="unlock-box">Each box needs {box?.referralsRequired ?? 10} friends who each watched {REFERRAL_QUALIFY_ADS} ads.</p>
        <button className="spin-button" disabled={opening || !box || box.available <= 0} onClick={openBox}>
          {opening ? "Opening…" : "Open box"}
        </button>
      </div>
    </div>
  );
}
