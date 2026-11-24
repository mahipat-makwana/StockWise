import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const MOVEMENT_TYPES = [
  { value: "", label: "All types" },
  { value: "stock_in", label: "Stock In" },
  { value: "stock_out", label: "Stock Out" },
  { value: "adjustment", label: "Adjustment" },
];

function StockHistory() {
  const [filters, setFilters] = useState({
    productId: "",
    type: "",
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["movements", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.type) params.set("type", filters.type);
      if (filters.productId) params.set("productId", filters.productId);
      const res = await api.get(`/stock/history?${params.toString()}`);
      return res.data.data;
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data.data;
    },
  });

  function update(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Movements</h1>
        <p className="text-sm text-slate-500">
          History of all stock-in, stock-out and adjustment operations.
        </p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <Label htmlFor="type" className="sr-only">
                Movement type
              </Label>
              <select
                id="type"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={filters.type}
                onChange={(e) => update("type", e.target.value)}
              >
                {MOVEMENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <Label htmlFor="productId" className="sr-only">
                Product ID
              </Label>
              <select
                id="productId"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                value={filters.productId}
                onChange={(e) => update("productId", e.target.value)}
              >
                <option value="">All products</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>{product.name} ({product.sku})</option>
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
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data || []).map((m) => (
                  <TableRow key={m._id}>
                    <TableCell>
                      {m.created_at
                        ? new Date(m.created_at).toLocaleString()
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          m.type === "stock_in"
                            ? "success"
                            : m.type === "stock_out"
                            ? "warning"
                            : "brand"
                        }
                      >
                        {m.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {m.productId?.name || "—"}
                      {m.productId?.sku ? (
                        <div className="text-xs text-slate-400">
                          {m.productId.sku}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>{m.quantity}</TableCell>
                    <TableCell className="text-slate-600">
                      {m.reason || "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {(data || []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-slate-500">
                      No movements found.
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

export default StockHistory;
