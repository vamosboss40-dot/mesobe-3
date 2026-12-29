import { useState } from "react";
import { Link } from "react-router";
import {
  IconCheck,
  IconCircleCheck,
  IconCopy,
  IconGift,
  IconHome,
  IconListCheck,
  IconMoon,
  IconPlayerPlay,
  IconSend,
  IconUser,
  IconUserPlus,
  IconUsers,
  IconX,
} from "@tabler/icons-react";

import { formatEtb, useMesobeStatus } from "@/lib/mesobe";

export function meta() {
  return [
    { title: "Refer & Earn · Mesobe Earn V2" },
    { name: "description", content: "Invite friends and earn MESOBE" },
  ];
}

const REFER_REWARD_MESOBE = 2500;

const rewards = [
  { amount: "+500", label: "Join bonus", icon: IconUserPlus },
  { amount: "15", label: "ads needed", icon: IconCircleCheck },
  { amount: "+2000", label: "activation bonus", icon: IconGift },
];

const stats = [
  { label: "FRIENDS", value: "0", tone: "purple" },
  { label: "ACTIVE", value: "0", tone: "green" },
  { label: "TOTAL EARNED", value: "0", tone: "gold" },
];

export default function ReferRoute() {
  const [message, setMessage] = useState("");
  const [softLight, setSoftLight] = useState(false);
  const status = useMesobeStatus().data;

  return (
    <main className={`mesobe-app ${softLight ? "mesobe-soft" : ""}`}>
      <div className="app-shell">
        <header className="top-bar">
          <div className="brand"><span className="brand-fruit">🍉</span><span>Mesobe Earn <b>V2</b></span></div>
          <div className="header-right"><span className="header-label">YOUR REWARDS SPACE</span><button className="moon-toggle" aria-label="Toggle background glow" onClick={() => setSoftLight(!softLight)}><IconMoon size={21} /></button></div>
        </header>
        <div className="lights" aria-hidden="true">{Array.from({ length: 16 }, (_, index) => <span key={index} />)}</div>

        <div className="content refer-content">
          <section className="holiday-banner">
            <span className="holiday-mark" aria-hidden="true">🍉</span>
            <div className="holiday-copy"><span>MESOBE EARN · CHRISTMAS EDITION</span><h1>Merry Christmas!</h1><p>A little joy. A little magic. Lots of MESOBE.</p></div>
            <span className="holiday-tree" aria-hidden="true">🎄</span>
          </section>

          <section className="refer-intro">
            <span className="tasks-eyebrow"><span>🍉</span> INVITE &amp; EARN</span>
            <h2>Refer &amp; Earn</h2>
          </section>

          <section className="refer-reward-card">
            <div className="refer-total">
              <span className="refer-badge" aria-hidden="true">🍉</span>
              <div><span className="refer-overline">YOU EARN PER FRIEND</span><strong>+{REFER_REWARD_MESOBE.toLocaleString("en-US")}</strong><p>MESOBE · ≈ {status ? formatEtb(REFER_REWARD_MESOBE, status.rate.etbPerMesobe) : "—"} ETB</p></div>
            </div>
            <div className="reward-breakdown">
              {rewards.map(({ amount, label, icon: Icon }) => (
                <div className="reward-step" key={label}><Icon size={25} /><strong>{amount}</strong><span>{label}</span></div>
              ))}
            </div>
            <div className="activation-note"><IconGift size={22} /><span>Friend becomes active after 15 watched ads</span></div>
          </section>

          <section className="refer-stats" aria-label="Referral totals">
            {stats.map(({ label, value, tone }) => <article className="refer-stat" key={label}><span>{label}</span><strong className={tone}>{value}</strong></article>)}
          </section>

          <section className="invite-card">
            <span className="invite-label">YOUR INVITE LINK</span>
            <p className="invite-placeholder">Your personal invite link will appear here</p>
            <div className="invite-actions">
              <button className="copy-invite" onClick={() => setMessage("Your personal invite link is not connected yet.")}><IconCopy size={23} /> Copy</button>
              <button className="share-invite" onClick={() => setMessage("Referral sharing is not connected yet.")}><IconSend size={23} /> Share</button>
            </div>
          </section>

          <section className="top-friends">
            <div className="top-friends-heading"><h3><span />Top friends</h3><span>0</span></div>
            <div className="friends-empty">No friends yet — share your link!</div>
          </section>
        </div>

        <nav className="bottom-nav" aria-label="Main navigation">
          <Link to="/"><IconHome size={23} stroke={1.8} /><span>Home</span></Link>
          <Link to="/tasks"><IconListCheck size={23} stroke={1.8} /><span>Tasks</span></Link>
          <Link to="/earn"><IconPlayerPlay size={23} stroke={1.8} /><span>Earn</span></Link>
          <Link to="/refer" className="selected" aria-current="page"><IconUsers size={23} stroke={1.8} /><span>Refer</span></Link>
          <Link to="/profile"><IconUser size={23} stroke={1.8} /><span>Profile</span></Link>
        </nav>
      </div>
      {message && <div className="toast" role="status"><IconCheck size={18} /><span>{message}</span><button aria-label="Dismiss message" onClick={() => setMessage("")}><IconX size={17} /></button></div>}
    </main>
  );
}
