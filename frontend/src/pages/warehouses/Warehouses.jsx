import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export default function Warehouses() {
  const client = useQueryClient();
  const [form, setForm] = useState({ code: "", name: "", address: "" });
  const { data = [], isLoading } = useQuery({ queryKey: ["warehouses", "all"], queryFn: async () => (await api.get("/warehouses?includeInactive=true")).data.data });
  const create = useMutation({ mutationFn: () => api.post("/warehouses", form), onSuccess: () => { client.invalidateQueries({ queryKey: ["warehouses"] }); setForm({ code: "", name: "", address: "" }); toast.success("Warehouse added"); }, onError: (error) => toast.error(getApiErrorMessage(error)) });
  const toggle = useMutation({ mutationFn: warehouse => api.patch(`/warehouses/${warehouse._id}`, { isActive: !warehouse.isActive }), onSuccess: () => client.invalidateQueries({ queryKey: ["warehouses"] }), onError: error => toast.error(getApiErrorMessage(error)) });
  return <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Warehouses</h1><p className="text-sm text-slate-500">Manage business locations. Managers are assigned one location.</p></div>
    <Card><CardHeader><CardTitle>Add warehouse</CardTitle></CardHeader><CardContent><form className="grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}><Input placeholder="Code" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required/><Input placeholder="Warehouse name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required/><Input placeholder="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })}/><Button className="sm:col-span-3" disabled={create.isPending}>Add warehouse</Button></form></CardContent></Card>
    <Card><CardHeader><CardTitle>Locations</CardTitle></CardHeader><CardContent>{isLoading ? "Loading…" : <div className="divide-y">{data.map(w => <div className="flex flex-wrap items-center justify-between gap-2 py-3" key={w._id}><span className="font-medium">{w.name} <small className="ml-2 text-slate-500">{w.code} · {w.address || "No address"} · {w.isActive ? "Active" : "Inactive"}</small></span><Button size="sm" variant="outline" onClick={() => toggle.mutate(w)}>{w.isActive ? "Deactivate" : "Reactivate"}</Button></div>)}</div>}</CardContent></Card>
  </div>;
}
