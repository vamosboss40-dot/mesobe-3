import { Link } from "react-router";

export function meta() {
  return [
    { title: "Admin · Mesobe Earn" },
    { name: "description", content: "Wallet review tools" },
  ];
}

export default function AdminIndexRoute() {
  return (
    <main className="mesobe-app">
      <div className="app-shell">
        <div className="content">
          <h1>Admin</h1>
          <p><Link to="/admin/deposits">Deposits</Link></p>
          <p><Link to="/admin/withdrawals">Withdrawals</Link></p>
        </div>
      </div>
    </main>
  );
}
