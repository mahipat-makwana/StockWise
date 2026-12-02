import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function PurchaseOrders() {
  const client = useQueryClient();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const emptyForm = () => ({
    warehouseId: "",
    items: [
      {
        productId: searchParams.get("productId") || "",
        quantityOrdered: searchParams.get("quantity") || "",
        unitPrice: "",
      },
    ],
    notes: "",
  });
  const [form, setForm] = useState(emptyForm);
  const { data: orders = [] } = useQuery({
    queryKey: ["purchase-orders"],
    queryFn: async () => (await api.get("/purchase-orders")).data.data,
  });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => (await api.get("/products")).data.data,
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => (await api.get("/warehouses")).data.data,
  });
  const refresh = () =>
    client.invalidateQueries({ queryKey: ["purchase-orders"] });
  const create = useMutation({
    mutationFn: () =>
      api.post("/purchase-orders", {
        ...form,
        items: form.items.map((item) => ({
          ...item,
          quantityOrdered: Number(item.quantityOrdered),
          unitPrice: Number(item.unitPrice),
        })),
      }),
    onSuccess: () => {
      refresh();
      setForm(emptyForm());
      toast.success("Draft purchase order created");
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const action = useMutation({
    mutationFn: ({ id, actionName, body }) =>
      api.post(`/purchase-orders/${id}/${actionName}`, body || {}),
    onSuccess: refresh,
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const role = user?.role;
  const price = (po) =>
    (po.items || [])
      .reduce((sum, item) => sum + item.quantityOrdered * item.unitPrice, 0)
      .toFixed(2);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Purchase orders</h1>
        <p className="text-sm text-slate-500">
          Prepare orders, approve them, and record delivered quantities here.
          Add delivered goods to inventory in Stock In, where batch and expiry
          details are captured.
        </p>
      </div>
      {role !== "auditor" && (
        <Card>
          <CardHeader>
            <CardTitle>New purchase order</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3 md:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                create.mutate();
              }}
            >
              {user?.warehouseId ? (
                <div className="h-10 rounded-md border px-3 py-2 text-sm">
                  {warehouses.find((w) => w._id === user.warehouseId)?.name ||
                    "Assigned warehouse"}
                </div>
              ) : (
                <select
                  className="h-10 rounded-md border px-3"
                  required
                  value={form.warehouseId}
                  onChange={(e) =>
                    setForm({ ...form, warehouseId: e.target.value })
                  }
                >
                  <option value="">Warehouse</option>
                  {warehouses.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              )}
              <div className="space-y-2 md:col-span-3">
                {form.items.map((item, index) => (
                  <div
                    className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_auto]"
                    key={index}
                  >
                    <select
                      className="h-10 rounded-md border px-3"
                      required
                      value={item.productId}
                      onChange={(e) =>
                        setForm((current) => ({
                          ...current,
                          items: current.items.map((line, i) =>
                            i === index
                              ? { ...line, productId: e.target.value }
                              : line,
                          ),
                        }))
                      }
                    >
                      <option value="">Product</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Quantity"
                      value={item.quantityOrdered}
                      onChange={(e) =>
                        setForm((current) => ({
                          ...current,
                          items: current.items.map((line, i) =>
                            i === index
                              ? { ...line, quantityOrdered: e.target.value }
                              : line,
                          ),
                        }))
                      }
                      aria-label={`Line ${index + 1} quantity`}
                      required
                    />
                    <Input
                      type="number"
                      placeholder="Unit Price"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) =>
                        setForm((current) => ({
                          ...current,
                          items: current.items.map((line, i) =>
                            i === index
                              ? { ...line, unitPrice: e.target.value }
                              : line,
                          ),
                        }))
                      }
                      aria-label={`Line ${index + 1} unit price`}
                      required
                    />
                    {form.items.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            items: current.items.filter((_, i) => i !== index),
                          }))
                        }
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      items: [
                        ...current.items,
                        { productId: "", quantityOrdered: "", unitPrice: "" },
                      ],
                    }))
                  }
                >
                  Add another line
                </Button>
              </div>
              <Input
                className="md:col-span-2"
                placeholder="Notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
              <Button disabled={create.isPending}>Create draft</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {orders.map((po) => (
              <div
                key={po._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
              >
                <div>
                  <div className="font-semibold">
                    {po.poNumber}{" "}
                    <span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">
                      {po.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="text-sm text-slate-500">
                    {po.warehouseId?.name} · {po.items?.length} line(s) ·{" "}
                    {price(po)}
                  </div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {(po.items || []).map((line) => (
                      <li key={line._id}>
                        {line.productId?.name || "Product"} ·{" "}
                        {line.quantityReceived}/{line.quantityOrdered} received
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex gap-2">
                  {po.status === "draft" && role !== "auditor" && (
                    <Button
                      size="sm"
                      onClick={() =>
                        action.mutate({ id: po._id, actionName: "submit" })
                      }
                    >
                      Submit
                    </Button>
                  )}
                  {po.status === "submitted" &&
                    ["owner", "manager"].includes(role) && (
                      <Button
                        size="sm"
                        onClick={() =>
                          action.mutate({ id: po._id, actionName: "approve" })
                        }
                      >
                        Approve
                      </Button>
                    )}
                  {["approved", "partially_received"].includes(po.status) &&
                    ["owner", "manager"].includes(role) && (
                      <Button
                        size="sm"
                        onClick={() => {
                          const item = po.items.find(
                            (i) => i.quantityReceived < i.quantityOrdered,
                          );
                          if (!item) return;
                          const rest =
                            item.quantityOrdered - item.quantityReceived;
                          const quantity = Number(
                            window.prompt(
                              `Record delivered quantity (up to ${rest})`,
                              String(rest),
                            ),
                          );
                          if (quantity)
                            action.mutate({
                              id: po._id,
                              actionName: "receive",
                              body: {
                                items: [
                                  {
                                    itemId: item._id,
                                    quantity,
                                  },
                                ],
                              },
                            });
                        }}
                      >
                        Record delivery
                      </Button>
                    )}
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <p className="text-sm text-slate-500">No purchase orders yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
