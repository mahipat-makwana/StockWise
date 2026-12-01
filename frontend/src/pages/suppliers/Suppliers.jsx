import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Truck } from "lucide-react";

function Suppliers() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });
  const [editingId, setEditingId] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => {
      const res = await api.get("/suppliers");
      return res.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingId) {
        return api.patch(`/suppliers/${editingId}`, payload);
      }
      return api.post("/suppliers", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setForm({ name: "", phone: "", email: "", address: "" });
      setEditingId(null);
      toast.success(editingId ? "Supplier updated" : "Supplier created");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/suppliers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Supplier deleted");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  function startEdit(supplier) {
    setEditingId(supplier._id);
    setForm({
      name: supplier.name || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
    });
  }

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    saveMutation.mutate(form);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Suppliers</h1>
        <p className="text-sm text-slate-500">
          Manage suppliers for your inventory batches.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {isOwner && (
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div className="space-y-2">
                <Label htmlFor="supplierName">Name</Label>
                <Input
                  id="supplierName"
                  placeholder="Acme Suppliers"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supplierPhone">Phone (10 digits)</Label>
                <Input
                  id="supplierPhone"
                  placeholder="9876543210"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supplierEmail">Email</Label>
                <Input
                  id="supplierEmail"
                  type="email"
                  placeholder="supplier@example.com"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="supplierAddress">Address</Label>
                <Input
                  id="supplierAddress"
                  placeholder="Warehouse address"
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                />
              </div>
              <div className="flex gap-3 sm:col-span-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  <Plus className="h-4 w-4" />
                  {editingId ? "Update" : "Add"}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingId(null);
                      setForm({ name: "", phone: "", email: "", address: "" });
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          )}

          <div className="mt-6 divide-y divide-slate-100">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
              </div>
            ) : error ? (
              <p className="py-6 text-center text-sm text-red-600">
                {getApiErrorMessage(error)}
              </p>
            ) : (
              (data || []).map((s) => (
                <div
                  key={s._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Truck className="h-5 w-5 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{s.name}</p>
                      <p className="wrap-break-words text-xs text-slate-500">
                        {s.phone}
                        {s.email ? ` · ${s.email}` : ""}
                      </p>
                    </div>
                  </div>
                  <Link className="px-2 text-xs text-brand-700 hover:underline" to={`/suppliers/${s._id}/ledger`}>Ledger</Link>
                  {isOwner && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => startEdit(s)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(s._id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
            {(data || []).length === 0 && !isLoading && (
              <p className="py-8 text-center text-sm text-slate-400">
                {isOwner
                  ? "No suppliers yet. Add your first one above."
                  : "No suppliers yet."}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default Suppliers;
