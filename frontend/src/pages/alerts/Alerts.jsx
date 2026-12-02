import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext.jsx";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Bell, RefreshCw, CheckCircle2 } from "lucide-react";

const ALERT_TYPES = [
  { value: "", label: "All types" },
  { value: "low_stock", label: "Low stock" },
  { value: "near_expiry", label: "Near expiry" },
  { value: "expired_stock", label: "Expired" },
];

const ALERT_STATUSES = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "resolved", label: "Resolved" },
];

function Alerts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ type: "", status: "active" });

  const { data, isLoading, error } = useQuery({
    queryKey: ["alerts", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.type) params.set("type", filters.type);
      if (filters.status) params.set("status", filters.status);
      const res = await api.get(`/alerts?${params.toString()}`);
      return res.data.data;
    },
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

  const { data: reorderItems = [], isLoading: isLoadingReorder, error: reorderError } = useQuery({
    queryKey: ["reorder"],
    queryFn: async () => (await api.get("/reorder")).data.data,
    refetchInterval: 60_000,
  });

  const generateMutation = useMutation({
    mutationFn: () => api.post("/alerts/generate"),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success(`Refreshed ${res.data.data.alerts.length} active alert(s)`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const resolveMutation = useMutation({
    mutationFn: (id) => api.patch(`/alerts/${id}/resolve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success("Alert resolved");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  function update(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Alerts &amp; Replenishment</h1>
          <p className="text-sm text-slate-500">
            Review stock and expiry alerts, then create purchase orders for items to restock.
          </p>
        </div>
        {user?.role === "owner" && <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
          >
            <RefreshCw
              className={`h-4 w-4 ${generateMutation.isPending ? "animate-spin" : ""}`}
            />
            Generate
          </Button>
        </div>}
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Restock suggestions</h2>
              <p className="text-sm text-slate-500">Products at or below their reorder threshold for this warehouse.</p>
            </div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-600">{reorderItems.length} to review</span>
          </div>
          {isLoadingReorder ? (
            <p className="py-6 text-sm text-slate-500">Loading restock suggestions…</p>
          ) : reorderError ? (
            <p className="py-6 text-sm text-red-600">{getApiErrorMessage(reorderError)}</p>
          ) : reorderItems.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">All products are above their reorder level.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-2">Product</th><th>SKU</th><th>On hand</th><th>Reorder level</th><th>Suggested order</th><th></th></tr></thead>
                <tbody>{reorderItems.map((row) => (
                  <tr key={row.product._id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 font-medium text-slate-900">{row.product.name}</td>
                    <td>{row.product.sku}</td>
                    <td>{row.onHand}</td>
                    <td>{row.product.reorderLevel}</td>
                    <td className="font-semibold">{row.suggestedQty}</td>
                    <td>{["owner", "manager", "staff"].includes(user?.role) ? <Link className="whitespace-nowrap font-medium text-brand-700 hover:underline" to={`/purchase-orders?productId=${row.product._id}&quantity=${row.suggestedQty}`}>Create PO</Link> : <span className="text-slate-500">Restock needed</span>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <Label htmlFor="type" className="sr-only">
                Alert type
              </Label>
              <select
                id="type"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={filters.type}
                onChange={(e) => update("type", e.target.value)}
              >
                {ALERT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <Label htmlFor="status" className="sr-only">
                Alert status
              </Label>
              <select
                id="status"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={filters.status}
                onChange={(e) => update("status", e.target.value)}
              >
                {ALERT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
            </div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-red-600">{getApiErrorMessage(error)}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data || []).map((alert) => (
                  <TableRow key={alert._id}>
                    <TableCell>
                      <Badge
                        variant={
                          alert.type === "low_stock"
                            ? "warning"
                            : alert.type === "expired_stock"
                            ? "danger"
                            : "info"
                        }
                      >
                        {alert.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-md truncate">
                      {alert.message}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          alert.status === "active" ? "danger" : "success"
                        }
                      >
                        {alert.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {alert.created_at
                        ? new Date(alert.created_at).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {alert.status === "active" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => resolveMutation.mutate(alert._id)}
                        >
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {(data || []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                        <Bell className="h-8 w-8 text-slate-300" />
                        No alerts found.
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Alerts;
