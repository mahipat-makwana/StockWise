import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
export default function Reorder() {
  const { data = [], isLoading } = useQuery({ queryKey: ["reorder"], queryFn: async () => (await api.get("/reorder")).data.data });
  return <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Reorder suggestions</h1><p className="text-sm text-slate-500">Products at or below their reorder threshold for your warehouse.</p></div><Card><CardHeader><CardTitle>{data.length} products need review</CardTitle></CardHeader><CardContent>{isLoading ? "Loading…" : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="py-2">Product</th><th>SKU</th><th>Available</th><th>Threshold</th><th>Suggested order</th><th></th></tr></thead><tbody>{data.map(row => <tr key={row.product._id} className="border-b"><td className="py-3">{row.product.name}</td><td>{row.product.sku}</td><td>{row.onHand}</td><td>{row.product.reorderLevel}</td><td className="font-semibold">{row.suggestedQty}</td><td><Link className="text-brand-700 hover:underline" to={`/purchase-orders?productId=${row.product._id}&quantity=${row.suggestedQty}`}>Create PO</Link></td></tr>)}</tbody></table>{!data.length && <p className="py-5 text-sm text-slate-500">All products are above their reorder level.</p>}</div>}</CardContent></Card></div>;
}
