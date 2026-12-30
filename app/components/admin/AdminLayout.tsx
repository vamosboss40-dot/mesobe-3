import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";

const SECTIONS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/deposits", label: "Deposits", end: false },
  { to: "/admin/withdrawals", label: "Withdrawals", end: false },
  { to: "/admin/redeem-codes", label: "Redeem codes", end: false },
  { to: "/admin/broadcast", label: "Broadcast", end: false },
];

export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <main className="mesobe-app admin-page">
      <div className="app-shell">
        <header className="admin-header">
          <Link to="/" className="admin-back" aria-label="Back to app">‹</Link>
          <div>
            <span className="admin-kicker">Mesobe Admin</span>
            <h1>{title}</h1>
            {subtitle && <p className="admin-subtitle">{subtitle}</p>}
          </div>
        </header>
        <nav className="admin-tabs" aria-label="Admin sections">
          {SECTIONS.map((section) => (
            <NavLink
              key={section.to}
              to={section.to}
              end={section.end}
              className={({ isActive }) => (isActive ? "admin-tab active" : "admin-tab")}
            >
              {section.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-body">{children}</div>
      </div>
    </main>
  );
}
