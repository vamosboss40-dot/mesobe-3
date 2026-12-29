import { useState } from "react";
import { Link } from "react-router";
import {
  IconCheck,
  IconCoin,
  IconFriends,
  IconHome,
  IconListCheck,
  IconMoon,
  IconPlayerPlay,
  IconRobot,
  IconSpeakerphone,
  IconUser,
  IconUsers,
  IconWorld,
  IconX,
} from "@tabler/icons-react";

export function meta() {
  return [
    { title: "Tasks · Melon Earn V2" },
    { name: "description", content: "Complete tasks and collect MELON" },
  ];
}

const categories = [
  { id: "Social", label: "Social", icon: IconSpeakerphone },
  { id: "Partner", label: "Partner", icon: IconFriends },
  { id: "Bots", label: "Bots", icon: IconRobot },
] as const;

const socialTasks = [
  { name: "Eaning Hub", icon: IconWorld, tone: "blue" },
  { name: "Free crypto hub", icon: IconCoin, tone: "purple" },
  { name: "Free Crypto Earn", icon: IconPlayerPlay, tone: "gold" },
];

export default function TasksRoute() {
  const [category, setCategory] = useState<(typeof categories)[number]["id"]>("Social");
  const [message, setMessage] = useState("");
  const [softLight, setSoftLight] = useState(false);
  const activeCategory = categories.find((item) => item.id === category)!;
  const tasks = category === "Social" ? socialTasks : [];

  return (
    <main className={`melon-app ${softLight ? "melon-soft" : ""}`}>
      <div className="app-shell">
        <header className="top-bar">
          <div className="brand"><span className="brand-fruit">🍉</span><span>Melon earn <b>V2</b></span></div>
          <div className="header-right"><span className="header-label">YOUR REWARDS SPACE</span><button className="moon-toggle" aria-label="Toggle background glow" onClick={() => setSoftLight(!softLight)}><IconMoon size={21} /></button></div>
        </header>
        <div className="lights" aria-hidden="true">{Array.from({ length: 16 }, (_, index) => <span key={index} />)}</div>

        <div className="content tasks-content">
          <section className="holiday-banner">
            <span className="holiday-mark" aria-hidden="true">🍉</span>
            <div className="holiday-copy"><span>MELON EARN · CHRISTMAS EDITION</span><h1>Merry Christmas!</h1><p>A little joy. A little magic. Lots of MELON.</p></div>
            <span className="holiday-tree" aria-hidden="true">🎄</span>
          </section>

          <div className="tasks-intro"><span className="tasks-eyebrow"><span>🍉</span> COMPLETE &amp; COLLECT</span><h2>Tasks</h2><p>Complete tasks, collect MELON</p></div>

          <div className="task-categories" aria-label="Task categories">
            {categories.map(({ id, label, icon: Icon }) => {
              const count = id === "Social" ? socialTasks.length : 0;
              return (
                <button key={id} className={`task-category ${category === id ? "active" : ""}`} aria-pressed={category === id} onClick={() => setCategory(id)}>
                  <span className="category-icon"><Icon size={23} stroke={1.8} /></span>
                  {count > 0 && <span className="category-count">{count}</span>}
                  <span className="category-label">{label}</span>
                </button>
              );
            })}
          </div>

          <section className="task-list" aria-live="polite">
            <div className="task-list-heading"><h3><span />{category}</h3><span>0/{tasks.length} done</span></div>
            {tasks.length ? tasks.map(({ name, icon: Icon, tone }) => (
              <article className="task-card" key={name}>
                <div className={`task-brand ${tone}`}><Icon size={28} stroke={1.8} /></div>
                <div className="task-info"><h4>{name}</h4><span className="task-reward"><IconCoin size={17} /> +100</span></div>
                <button className="task-start" onClick={() => setMessage("This task link is not connected yet.")}>Start</button>
              </article>
            )) : (
              <div className="task-empty">No {category.toLowerCase()} tasks yet</div>
            )}
          </section>
        </div>

        <nav className="bottom-nav" aria-label="Main navigation">
          <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><IconHome size={23} stroke={1.8} /><span>Home</span></Link>
          <Link to="/tasks" className="selected" aria-current="page"><IconListCheck size={23} stroke={1.8} /><span>Tasks</span></Link>
          <Link to="/earn"><IconPlayerPlay size={23} stroke={1.8} /><span>Earn</span></Link>
          <Link to="/refer"><IconUsers size={23} stroke={1.8} /><span>Refer</span></Link>
          <Link to="/profile"><IconUser size={23} stroke={1.8} /><span>Profile</span></Link>
        </nav>
      </div>
      {message && <div className="toast" role="status"><IconCheck size={18} /><span>{message}</span><button aria-label="Dismiss message" onClick={() => setMessage("")}><IconX size={17} /></button></div>}
    </main>
  );
}
