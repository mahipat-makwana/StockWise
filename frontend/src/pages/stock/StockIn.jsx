import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowDownCircle } from "lucide-react";

function StockIn() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    productId: "",
    supplierId: "",
    batchNumber: "",
    quantity: "",
    unitCost: "",
    expiryDate: "",
    reason: "",
  });

  const { data: products = [], error: productsError } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data.data;
    },
  });

  const { data: suppliers = [], error: suppliersError } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => {
      const res = await api.get("/suppliers");
      return res.data.data;
    },
  });

  const mutation = useMutation({
    mutationFn: (payload) => api.post("/stock/in", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      queryClient.invalidateQueries({ queryKey: ["movements"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success("Stock received successfully");
      setForm({
        productId: "",
        supplierId: "",
        batchNumber: "",
        quantity: "",
        unitCost: "",
        expiryDate: "",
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
      unitCost: Number(form.unitCost || 0),
    });
  }

  const selectedProduct = products.find((p) => p._id === form.productId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Stock In</h1>
        <p className="text-sm text-slate-500">
          Receive new inventory and create a batch.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {(productsError || suppliersError) && (
            <p className="mb-4 text-sm text-red-600">
              {getApiErrorMessage(productsError || suppliersError)}
            </p>
          )}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="productId">Product</Label>
              <select
                id="productId"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={form.productId}
                onChange={(e) => update("productId", e.target.value)}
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
              <Label htmlFor="supplierId">Supplier (optional)</Label>
              <select
                id="supplierId"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={form.supplierId}
                onChange={(e) => update("supplierId", e.target.value)}
              >
                <option value="">Select supplier...</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="batchNumber">Batch number</Label>
              <Input
                id="batchNumber"
                placeholder="B-2024-001"
                value={form.batchNumber}
                onChange={(e) => update("batchNumber", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="100"
                value={form.quantity}
                onChange={(e) => update("quantity", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="unitCost">Unit cost</Label>
              <Input
                id="unitCost"
                type="number"
                min="0"
                step="0.01"
                placeholder="50.00"
                value={form.unitCost}
                onChange={(e) => update("unitCost", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiryDate">
                Expiry date {selectedProduct?.expiryTracking ? "(required)" : ""}
              </Label>
              <Input
                id="expiryDate"
                type="date"
                value={form.expiryDate}
                onChange={(e) => update("expiryDate", e.target.value)}
                required={selectedProduct?.expiryTracking}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="reason">Reason</Label>
              <Input
                id="reason"
                placeholder="e.g. Monthly restock"
                value={form.reason}
                onChange={(e) => update("reason", e.target.value)}
                required
              />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={mutation.isPending}>
                <ArrowDownCircle className="h-4 w-4" />
                {mutation.isPending ? "Receiving..." : "Receive Stock"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default StockIn;
