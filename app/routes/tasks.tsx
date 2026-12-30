import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  IconCheck,
  IconFriends,
  IconHome,
  IconListCheck,
  IconMoon,
  IconPlayerPlay,
  IconPlus,
  IconRobot,
  IconSpeakerphone,
  IconUser,
  IconUsers,
  IconX,
} from "@tabler/icons-react";

import { AdminNavLink } from "@/components/AdminNavLink";
import { ChannelCampaigns } from "@/components/earn/ChannelCampaigns";
import { SocialCampaignCard } from "@/components/earn/SocialCampaignCard";
import { socialApi, type SocialCampaign } from "@/lib/social";

export function meta() {
  return [
    { title: "Tasks · Mesobe Earn V2" },
    { name: "description", content: "Complete tasks and collect MESOBE" },
  ];
}

const categories = [
  { id: "Social", label: "Social", icon: IconSpeakerphone },
  { id: "Partner", label: "Partner", icon: IconFriends },
  { id: "Bots", label: "Bots", icon: IconRobot },
  { id: "AddCamp", label: "Add camp", icon: IconPlus },
] as const;

export default function TasksRoute() {
  const [category, setCategory] = useState<(typeof categories)[number]["id"]>("Social");
  const [message, setMessage] = useState("");
  const [softLight, setSoftLight] = useState(false);
  const campaignsQuery = useQuery({
    queryKey: ["social-campaigns"],
    queryFn: () => socialApi<{ campaigns: SocialCampaign[] }>("campaigns"),
    retry: false,
    refetchInterval: 15_000,
  });
  const campaigns = campaignsQuery.data?.campaigns ?? [];
  const tasks = category === "Social" ? campaigns : [];
  const doneCount = tasks.filter((task) => task.claimed).length;

  return (
    <main className={`mesobe-app ${softLight ? "mesobe-soft" : ""}`}>
      <div className="app-shell">
        <header className="top-bar">
          <div className="brand"><span className="brand-fruit">🪙</span><span>Mesobe Earn <b>V2</b></span></div>
          <div className="header-right"><span className="header-label">YOUR REWARDS SPACE</span><button className="moon-toggle" aria-label="Toggle background glow" onClick={() => setSoftLight(!softLight)}><IconMoon size={21} /></button></div>
        </header>
        <div className="lights" aria-hidden="true">{Array.from({ length: 16 }, (_, index) => <span key={index} />)}</div>

        <div className="content tasks-content">
          <section className="holiday-banner holiday-banner-art">
            <img src="https://cdn.builder.io/api/v1/image/assets%2F55c473771fe24e9f80b5e8c6ef532dd5%2F7c83d36822364dbaa3f6ded1d8a744d5?format=webp&width=800&height=1200" alt="Mesobe Earn: Watch Ads and Earn Rewards" />
          </section>

          <div className="tasks-intro"><span className="tasks-eyebrow"><span>🪙</span> COMPLETE &amp; COLLECT</span><h2>Tasks</h2><p>Complete tasks, collect MESOBE</p></div>

          <div className="task-categories" aria-label="Task categories">
            {categories.map(({ id, label, icon: Icon }) => {
              const count = id === "Social" ? campaigns.length : 0;
              return (
                <button key={id} className={`task-category ${category === id ? "active" : ""}`} aria-pressed={category === id} onClick={() => setCategory(id)}>
                  <span className="category-icon"><Icon size={23} stroke={1.8} /></span>
                  {count > 0 && <span className="category-count">{count}</span>}
                  <span className="category-label">{label}</span>
                </button>
              );
            })}
          </div>

          {category === "AddCamp" ? (
            <ChannelCampaigns onMessage={setMessage} />
          ) : (
          <section className="task-list" aria-live="polite">
            <div className="task-list-heading"><h3><span />{category}</h3><span>{doneCount}/{tasks.length} done</span></div>
            {category === "Social" && campaignsQuery.isError && (
              <div className="task-empty">Could not load channel tasks. Open this app from Telegram.</div>
            )}
            {tasks.length ? (
              <div className="task-grid">
                {tasks.map((campaign) => (
                  <SocialCampaignCard key={campaign.id} campaign={campaign} onMessage={setMessage} />
                ))}
              </div>
            ) : (
              <div className="task-empty">No {category.toLowerCase()} tasks yet</div>
            )}
          </section>
          )}
        </div>

        <nav className="bottom-nav" aria-label="Main navigation">
          <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><IconHome size={23} stroke={1.8} /><span>Home</span></Link>
          <Link to="/tasks" className="selected" aria-current="page"><IconListCheck size={23} stroke={1.8} /><span>Tasks</span></Link>
          <Link to="/earn"><IconPlayerPlay size={23} stroke={1.8} /><span>Earn</span></Link>
          <Link to="/refer"><IconUsers size={23} stroke={1.8} /><span>Refer</span></Link>
          <Link to="/profile"><IconUser size={23} stroke={1.8} /><span>Profile</span></Link>
          <AdminNavLink />
        </nav>
      </div>
      {message && <div className="toast" role="status"><IconCheck size={18} /><span>{message}</span><button aria-label="Dismiss message" onClick={() => setMessage("")}><IconX size={17} /></button></div>}
    </main>
  );
}
