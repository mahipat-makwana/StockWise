import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, FolderTree } from "lucide-react";

function Categories() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await api.get("/categories");
      return res.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingId) {
        return api.patch(`/categories/${editingId}`, payload);
      }
      return api.post("/categories", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setName("");
      setDescription("");
      setEditingId(null);
      toast.success(editingId ? "Category updated" : "Category created");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Category deleted");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  function startEdit(cat) {
    setEditingId(cat._id);
    setName(cat.name);
    setDescription(cat.description || "");
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) return;
    saveMutation.mutate({ name: name.trim(), description: description.trim() });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Categories</h1>
        <p className="text-sm text-slate-500">Organize your products into categories.</p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {isOwner && <form onSubmit={handleSubmit} className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
            <div className="space-y-2">
              <Label htmlFor="categoryName">Category name</Label>
              <Input
                id="categoryName"
                placeholder="e.g. Grains"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="categoryDescription">Description <span className="font-normal text-slate-400">(optional)</span></Label>
              <Textarea
                id="categoryDescription"
                placeholder="Describe the products in this category"
                rows={1}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-9 resize-y"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={saveMutation.isPending}>
                <Plus className="h-4 w-4" />
                {saveMutation.isPending ? "Saving…" : editingId ? "Update" : "Add"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingId(null);
                    setName("");
                    setDescription("");
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>}

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
            </div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-red-600">{getApiErrorMessage(error)}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {(data || []).map((cat) => (
                <li key={cat._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <FolderTree className="h-5 w-5 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{cat.name}</p>
                      {cat.description && (
                        <p className="break-words text-xs text-slate-500">{cat.description}</p>
                      )}
                    </div>
                  </div>
                  {isOwner && <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => startEdit(cat)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(cat._id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>}
                </li>
              ))}
              {(data || []).length === 0 && (
                <li className="py-8 text-center text-sm text-slate-400">
                  {isOwner ? "No categories yet. Add your first one above." : "No categories yet."}
                </li>
              )}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Categories;
