import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
export default function SupplierLedger() {
  const { supplierId } = useParams(); const { user } = useAuth(); const client = useQueryClient();
  const [amount, setAmount] = useState(""); const [note, setNote] = useState(""); const [rating, setRating] = useState({ purchaseOrderId: "", rating: 5, comment: "" });
  const { data } = useQuery({ queryKey: ["supplier-ledger", supplierId], queryFn: async () => (await api.get(`/suppliers/${supplierId}/ledger`)).data.data });
  const { data: orders = [] } = useQuery({ queryKey: ["purchase-orders"], queryFn: async () => (await api.get("/purchase-orders")).data.data });
  const pay = useMutation({ mutationFn: () => api.post(`/suppliers/${supplierId}/payments`, { amount: Number(amount), note }), onSuccess: () => { client.invalidateQueries({ queryKey: ["supplier-ledger", supplierId] }); setAmount(""); setNote(""); toast.success("Payment recorded"); }, onError: e => toast.error(getApiErrorMessage(e)) });
  const rate = useMutation({ mutationFn: () => api.post(`/suppliers/${supplierId}/ratings`, rating), onSuccess: () => { toast.success("Supplier rating saved"); setRating({ purchaseOrderId: "", rating: 5, comment: "" }); }, onError: e => toast.error(getApiErrorMessage(e)) });
  const received = orders.filter(po => po.status === "received" && String(po.supplierId?._id || po.supplierId) === supplierId);
  return <div className="space-y-6"><div><Link className="text-sm text-brand-700" to="/suppliers">← Suppliers</Link><h1 className="mt-2 text-2xl font-semibold">{data?.supplier?.name || "Supplier ledger"}</h1><p className="text-sm text-slate-500">Ledger entries and delivery ratings.</p></div>
    <Card><CardHeader><CardTitle>Balance due: {Number(data?.balance || 0).toFixed(2)}</CardTitle></CardHeader><CardContent><div className="divide-y">{(data?.entries || []).map(entry => <div key={entry._id} className="flex justify-between py-3 text-sm"><span>{entry.type} · {entry.note || ""}</span><span className={entry.amount < 0 ? "text-emerald-700" : ""}>{entry.amount.toFixed(2)}</span></div>)}</div>{!data?.entries?.length && <p className="text-sm text-slate-500">No ledger entries yet.</p>}</CardContent></Card>
    <Card><CardHeader><CardTitle>Delivery ratings {data?.averageRating ? `· ${data.averageRating.toFixed(1)} / 5` : ""}</CardTitle></CardHeader><CardContent><div className="divide-y">{(data?.ratings || []).map(item => <div key={item._id} className="flex justify-between py-3 text-sm"><span>{item.purchaseOrderId?.poNumber} · {item.comment || "No comment"}</span><span>{item.rating} / 5</span></div>)}</div>{!data?.ratings?.length && <p className="text-sm text-slate-500">No ratings yet.</p>}</CardContent></Card>
    {user?.role === "owner" && <Card><CardHeader><CardTitle>Record supplier payment</CardTitle></CardHeader><CardContent><form className="flex flex-wrap gap-3" onSubmit={e => { e.preventDefault(); pay.mutate(); }}><Input className="max-w-48" type="number" min="0.01" step="0.01" placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value)} required/><Input className="max-w-md" placeholder="Note" value={note} onChange={e => setNote(e.target.value)}/><Button disabled={pay.isPending}>Record payment</Button></form></CardContent></Card>}
    {["owner", "manager"].includes(user?.role) && <Card><CardHeader><CardTitle>Rate a completed order</CardTitle></CardHeader><CardContent><form className="grid gap-3 md:grid-cols-4" onSubmit={e => { e.preventDefault(); rate.mutate(); }}><select className="h-10 rounded-md border px-3" required value={rating.purchaseOrderId} onChange={e => setRating({ ...rating, purchaseOrderId: e.target.value })}><option value="">Received order</option>{received.map(po => <option key={po._id} value={po._id}>{po.poNumber}</option>)}</select><select className="h-10 rounded-md border px-3" value={rating.rating} onChange={e => setRating({ ...rating, rating: Number(e.target.value) })}>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select><Input placeholder="Comment" value={rating.comment} onChange={e => setRating({ ...rating, comment: e.target.value })}/><Button disabled={rate.isPending}>Save rating</Button></form></CardContent></Card>}
  </div>;
}
