import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { SlidersHorizontal } from "lucide-react";

function StockAdjustment() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    productId: "",
    batchId: "",
    quantity: "",
    direction: "increase",
    reason: "",
  });

  const { data: products = [], error: productsError } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data.data;
    },
  });

  const { data: batches = [], error: batchesError } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const res = await api.get("/batches");
      return res.data.data;
    },
  });

  const productBatches = batches.filter((batch) => batch.productId?._id === form.productId);

  const mutation = useMutation({
    mutationFn: (payload) => api.post("/stock/adjustment", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["movements"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success("Stock adjusted successfully");
      setForm({
        productId: "",
        batchId: "",
        quantity: "",
        direction: "increase",
        reason: "",
      });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    mutation.mutate({
      ...form,
      quantity: Number(form.quantity),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Stock Adjustment</h1>
        <p className="text-sm text-slate-500">
          Manually adjust batch quantities (e.g. for spoilage or count errors).
        </p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {(productsError || batchesError) && (
            <p className="mb-4 text-sm text-red-600">
              {getApiErrorMessage(productsError || batchesError)}
            </p>
          )}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="productId">Product</Label>
              <select
                id="productId"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={form.productId}
                onChange={(e) => {
                  update("productId", e.target.value);
                  update("batchId", "");
                }}
                required
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="batchId">Batch</Label>
              <select
                id="batchId"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={form.batchId}
                onChange={(e) => update("batchId", e.target.value)}
                disabled={!form.productId}
                required
              >
                <option value="">Select batch...</option>
                {productBatches.map((batch) => (
                  <option key={batch._id} value={batch._id}>
                    {batch.batchNumber || batch._id} · remaining {batch.remainingQty}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="10"
                value={form.quantity}
                onChange={(e) => update("quantity", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="direction">Direction</Label>
              <select
                id="direction"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={form.direction}
                onChange={(e) => update("direction", e.target.value)}
              >
                <option value="increase">Increase</option>
                <option value="decrease">Decrease</option>
              </select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="reason">Reason</Label>
              <Input
                id="reason"
                placeholder="e.g. Damaged during handling"
                value={form.reason}
                onChange={(e) => update("reason", e.target.value)}
                required
              />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={mutation.isPending}>
                <SlidersHorizontal className="h-4 w-4" />
                {mutation.isPending ? "Adjusting..." : "Adjust Stock"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default StockAdjustment;
