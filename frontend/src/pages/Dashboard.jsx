import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext.jsx";
import api, { getApiErrorMessage } from "@/lib/api";
import StatCard from "@/components/layout/statCard";
import {
  Package,
  Layers,
  Truck,
  AlertTriangle,
  TrendingUp,
  Clock,
} from "lucide-react";

function Dashboard() {
  const { user } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await api.get("/dashboard");
      return res.data.data;
    },
    refetchInterval: 60_000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-700">
        {getApiErrorMessage(error)}
      </div>
    );
  }

  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">
          Welcome back, {user?.name || "User"}. Here's your business overview.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Products"
          value={summary.totalProducts ?? 0}
          icon={Package}
          tone="brand"
        />
        <StatCard
          title="Categories"
          value={summary.totalCategories ?? 0}
          icon={Layers}
          tone="info"
        />
        <StatCard
          title="Suppliers"
          value={summary.totalSuppliers ?? 0}
          icon={Truck}
          tone="warning"
        />
        <StatCard
          title="Available Stock"
          value={summary.totalAvailableStock ?? 0}
          icon={TrendingUp}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Low Stock Items"
          value={summary.lowStockProducts ?? 0}
          icon={AlertTriangle}
          tone="danger"
        />
        <StatCard
          title="Near Expiry Batches"
          value={summary.nearExpiryBatches ?? 0}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          title="Expired Batches"
          value={summary.expiredBatches ?? 0}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Recent Activity</h2>
        <p className="text-sm text-slate-500">Latest stock movements</p>
        <div className="mt-4 space-y-3">
          {(data?.recentMovements || []).map((m) => (
            <div
              key={m._id}
              className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2 text-sm"
            >
              <div>
                <p className="font-medium text-slate-900">
                  {m.type?.replace("_", " ").toUpperCase()}
                </p>
                <p className="text-xs text-slate-500">
                  {m.productId?.name || "Unknown product"} · {m.quantity}{" "}
                  {m.productId?.unit || "units"}
                </p>
              </div>
              <span className="text-xs text-slate-400">
                {new Date(m.created_at).toLocaleDateString()}
              </span>
            </div>
          ))}
          {(data?.recentMovements || []).length === 0 && (
            <p className="text-sm text-slate-400">No recent movements.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
