import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";

function ProductForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    name: "",
    sku: "",
    barcode: "",
    description: "",
    categoryId: "",
    unit: "",
    reorderLevel: 0,
    expiryTracking: false,
  });

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const res = await api.get(`/products/${id}`);
      return res.data.data;
    },
    enabled: isEdit,
  });

  const { data: categories = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await api.get("/categories");
      return res.data.data;
    },
  });

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || "",
        sku: product.sku || "",
        barcode: product.barcode || "",
        description: product.description || "",
        categoryId: product.categoryId?._id || product.categoryId || "",
        unit: product.unit || "",
        reorderLevel: product.reorderLevel ?? 0,
        expiryTracking: product.expiryTracking ?? false,
      });
    }
  }, [product]);

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (isEdit) {
        return api.patch(`/products/${id}`, payload);
      }
      return api.post("/products", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success(isEdit ? "Product updated" : "Product created");
      navigate("/products");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    saveMutation.mutate(form);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/products")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {isEdit ? "Edit Product" : "New Product"}
          </h1>
          <p className="text-sm text-slate-500">
            {isEdit ? "Update product details" : "Add a new product to your catalog"}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="name">Product name</Label>
                <Input
                  id="name"
                  placeholder="Basmati Rice"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku">SKU</Label>
                <Input
                  id="sku"
                  placeholder="RICE-001"
                  value={form.sku}
                  onChange={(e) => update("sku", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="barcode">Barcode (optional)</Label>
                <Input
                  id="barcode"
                  placeholder="8901234567890"
                  value={form.barcode}
                  onChange={(e) => update("barcode", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Input
                  id="unit"
                  placeholder="kg / liter / piece"
                  value={form.unit}
                  onChange={(e) => update("unit", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category</Label>
                <select
                  id="categoryId"
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={form.categoryId}
                  onChange={(e) => update("categoryId", e.target.value)}
                  required
                  disabled={isLoadingCategories}
                >
                  <option value="">Select category...</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reorderLevel">Reorder level</Label>
                <Input
                  id="reorderLevel"
                  type="number"
                  min="0"
                  value={form.reorderLevel}
                  onChange={(e) => update("reorderLevel", Number(e.target.value) || 0)}
                />
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <input
                  id="expiryTracking"
                  type="checkbox"
                  checked={form.expiryTracking}
                  onChange={(e) => update("expiryTracking", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <Label htmlFor="expiryTracking">Track expiry dates for this product</Label>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={3}
                  placeholder="Optional product description"
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </div>
              <div className="flex gap-3 sm:col-span-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  <Save className="h-4 w-4" />
                  {saveMutation.isPending ? "Saving..." : "Save"}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate("/products")}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ProductForm;
