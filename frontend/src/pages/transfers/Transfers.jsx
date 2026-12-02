import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function Transfers() {
  const client = useQueryClient();
  const { user } = useAuth();
  const [form, setForm] = useState({
    sourceBatchId: "",
    toWarehouseId: "",
    quantity: "",
    note: "",
  });
  const { data: batches = [] } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => (await api.get("/batches")).data.data,
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => (await api.get("/warehouses")).data.data,
  });
  const { data: transfers = [] } = useQuery({
    queryKey: ["transfers"],
    queryFn: async () => (await api.get("/transfers")).data.data,
  });
  const create = useMutation({
    mutationFn: () =>
      api.post("/transfers", { ...form, quantity: Number(form.quantity) }),
    onSuccess: () => {
      client.invalidateQueries();
      toast.success("Transfer completed");
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Stock transfers</h1>
        <p className="text-sm text-slate-500">
          Move stock between warehouses while preserving batch and expiry
          details.
        </p>
      </div>
      {user?.role === "owner" && (
        <Card>
          <CardHeader>
            <CardTitle>New transfer</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3 md:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                create.mutate();
              }}
            >
              <select
                className="h-10 rounded-md border px-3"
                required
                value={form.sourceBatchId}
                onChange={(e) =>
                  setForm({ ...form, sourceBatchId: e.target.value })
                }
              >
                <option value="">Source batch</option>
                {batches
                  .filter(
                    (b) =>
                      b.remainingQty > 0 &&
                      (user.role !== "manager" ||
                        b.warehouseId === user.warehouseId),
                  )
                  .map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.productId?.name} · {b.batchNumber || b._id.slice(-5)} ·{" "}
                      {b.remainingQty}
                    </option>
                  ))}
              </select>
              <select
                className="h-10 rounded-md border px-3"
                required
                value={form.toWarehouseId}
                onChange={(e) =>
                  setForm({ ...form, toWarehouseId: e.target.value })
                }
              >
                <option value="">Destination</option>
                {warehouses
                  .filter(
                    (w) =>
                      w._id !==
                      batches.find((b) => b._id === form.sourceBatchId)
                        ?.warehouseId,
                  )
                  .map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name}
                    </option>
                  ))}
              </select>
              <Input
                type="number"
                min="1"
                placeholder="Quantity"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                required
              />
              <Input
                placeholder="Note"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
              <Button disabled={create.isPending}>Transfer stock</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Recent transfers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {transfers.map((t) => (
              <div key={t._id} className="flex justify-between py-3 text-sm">
                <span>
                  {t.productId?.name} · {t.quantity} units
                </span>
                <span>
                  {t.fromWarehouseId?.name} → {t.toWarehouseId?.name}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
