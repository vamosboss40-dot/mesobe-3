import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { walletApi, type DepositRequest, type WithdrawalRequest } from "@/lib/wallet";

export function meta() {
  return [
    { title: "Admin · Mesobe Earn" },
    { name: "description", content: "Wallet review tools" },
  ];
}

export default function AdminIndexRoute() {
  const deposits = useQuery({
    queryKey: ["admin-deposits", "pending"],
    queryFn: () => walletApi<{ deposits: DepositRequest[] }>("admin/deposits?status=pending"),
    retry: false,
    refetchInterval: 20_000,
  });
  const withdrawals = useQuery({
    queryKey: ["admin-withdrawals", "pending"],
    queryFn: () => walletApi<{ withdrawals: WithdrawalRequest[] }>("admin/withdrawals?status=pending"),
    retry: false,
    refetchInterval: 20_000,
  });

  const pendingDeposits = deposits.data?.deposits.length;
  const pendingWithdrawals = withdrawals.data?.withdrawals.length;

  return (
    <AdminLayout title="Overview" subtitle="Review requests and talk to your users.">
      <div className="admin-stats">
        <Link to="/admin/deposits" className="admin-stat">
          <span>Pending deposits</span>
          <strong>{pendingDeposits ?? "–"}</strong>
        </Link>
        <Link to="/admin/withdrawals" className="admin-stat">
          <span>Pending withdrawals</span>
          <strong>{pendingWithdrawals ?? "–"}</strong>
        </Link>
      </div>

      <div className="admin-tiles">
        <Link to="/admin/deposits" className="admin-tile">
          <strong>Deposits</strong>
          <span>Approve or reject top-ups</span>
        </Link>
        <Link to="/admin/withdrawals" className="admin-tile">
          <strong>Withdrawals</strong>
          <span>Mark payouts as paid</span>
        </Link>
        <Link to="/admin/redeem-codes" className="admin-tile">
          <strong>Redeem codes</strong>
          <span>Create MESOBE codes</span>
        </Link>
        <Link to="/admin/broadcast" className="admin-tile">
          <strong>Broadcast</strong>
          <span>Send text or an image to all users</span>
        </Link>
      </div>
    </AdminLayout>
  );
}
