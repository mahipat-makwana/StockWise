import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext.jsx";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, FolderTree } from "lucide-react";

function Products() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data.data;
    },
  });

  const { data: categories = [], isLoading: isLoadingCategories, error: categoriesError } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.data,
    enabled: isOwner,
  });

  const saveCategoryMutation = useMutation({
    mutationFn: (payload) => editingCategoryId
      ? api.patch(`/categories/${editingCategoryId}`, payload)
      : api.post("/categories", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setCategoryName("");
      setCategoryDescription("");
      setEditingCategoryId(null);
      toast.success(editingCategoryId ? "Category updated" : "Category created");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Category deleted");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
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

      {isOwner && (
        <Card>
          <details>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 sm:px-6">
              <span className="flex items-center gap-3">
                <FolderTree className="h-5 w-5 text-brand-600" />
                <span>
                  <span className="block font-semibold text-slate-900">Product categories</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{categories.length} categories · used in product setup</span>
                </span>
              </span>
              <span className="text-sm font-medium text-brand-600">Manage</span>
            </summary>
            <div className="border-t border-slate-200 p-4 sm:p-6">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (categoryName.trim()) saveCategoryMutation.mutate({ name: categoryName.trim(), description: categoryDescription.trim() });
                }}
                className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end"
              >
                <div className="space-y-2">
                  <Label htmlFor="productCategoryName">Category name</Label>
                  <Input id="productCategoryName" placeholder="e.g. Grains" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="productCategoryDescription">Description <span className="font-normal text-slate-400">(optional)</span></Label>
                  <Textarea id="productCategoryDescription" placeholder="Describe this product category" rows={1} value={categoryDescription} onChange={(event) => setCategoryDescription(event.target.value)} className="min-h-10 resize-y" />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={saveCategoryMutation.isPending}>
                    <Plus className="h-4 w-4" />
                    {saveCategoryMutation.isPending ? "Saving…" : editingCategoryId ? "Update" : "Add category"}
                  </Button>
                  {editingCategoryId && <Button type="button" variant="outline" onClick={() => { setEditingCategoryId(null); setCategoryName(""); setCategoryDescription(""); }}>Cancel</Button>}
                </div>
              </form>

              {categoriesError ? (
                <p className="text-sm text-red-600">{getApiErrorMessage(categoriesError)}</p>
              ) : isLoadingCategories ? (
                <p className="py-3 text-sm text-slate-500">Loading categories…</p>
              ) : categories.length === 0 ? (
                <p className="py-3 text-sm text-slate-500">No categories yet. Add one above.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {categories.map((category) => (
                    <li key={category._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">{category.name}</p>
                        {category.description && <p className="break-words text-xs text-slate-500">{category.description}</p>}
                      </div>
                      <div className="flex gap-1">
                        <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${category.name}`} onClick={() => { setEditingCategoryId(category._id); setCategoryName(category.name); setCategoryDescription(category.description || ""); }}><Pencil className="h-4 w-4" /></Button>
                        <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${category.name}`} disabled={deleteCategoryMutation.isPending} onClick={() => deleteCategoryMutation.mutate(category._id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        </Card>
      )}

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
