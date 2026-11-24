import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext.jsx";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";

function Products() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => api.delete(`/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success("Product deleted");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const products = data || [];
  const filtered = products.filter((p) =>
    [p.name, p.sku, p.unit]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500">Manage your product catalog.</p>
        </div>
        {isOwner && (
          <Link to="/products/new">
            <Button>
              <Plus className="h-4 w-4" />
              New Product
            </Button>
          </Link>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by name, SKU or unit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
            </div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-red-600">
              {getApiErrorMessage(error)}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Reorder</TableHead>
                  <TableHead>Expiry</TableHead>
                  {isOwner && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isOwner ? 6 : 5} className="py-8 text-center text-slate-500">
                      {isOwner ? (
                        <>No products found. <Link to="/products/new" className="text-brand-600 hover:underline">Create one</Link>.</>
                      ) : "No products found."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((p) => (
                    <TableRow key={p._id}>
                      <TableCell className="font-medium">
                        {isOwner ? (
                          <Link to={`/products/${p._id}/edit`} className="text-brand-600 hover:underline">{p.name}</Link>
                        ) : p.name}
                      </TableCell>
                      <TableCell>
                        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                          {p.sku}
                        </code>
                      </TableCell>
                      <TableCell>{p.unit}</TableCell>
                      <TableCell>{p.reorderLevel ?? 0}</TableCell>
                      <TableCell>
                        <Badge variant={p.expiryTracking ? "brand" : "default"} size="sm">
                          {p.expiryTracking ? "On" : "Off"}
                        </Badge>
                      </TableCell>
                      {isOwner && <TableCell className="text-right">
                        {isOwner && <>
                        <Link to={`/products/${p._id}/edit`}>
                          <Button variant="ghost" size="icon">
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(p._id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                        </>}
                      </TableCell>}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Products;
