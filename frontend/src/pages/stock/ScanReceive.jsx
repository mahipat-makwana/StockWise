import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext.jsx";
import BarcodeScanner from "@/components/BarcodeScanner.jsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { ScanBarcode, ArrowDownCircle, RotateCcw, Search } from "lucide-react";

const SELECT_CLASS =
  "flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm";

const EMPTY_PRODUCT = {
  name: "",
  sku: "",
  description: "",
  categoryId: "",
  unit: "",
  reorderLevel: 0,
  expiryTracking: false,
};

const EMPTY_BATCH = {
  supplierId: "",
  batchNumber: "",
  quantity: "",
  unitCost: "",
  expiryDate: "",
  reason: "Received via barcode scan",
};

const SOURCE_MESSAGES = {
  catalog: "Found in your catalog.",
  external:
    "Not in your catalog yet. We filled in details from a public product database. Please check them before saving.",
  none: "Barcode not found anywhere. Enter the product details yourself.",
};

function ScanReceive() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";
  const queryClient = useQueryClient();

  const [step, setStep] = useState("scan"); // "scan" | "details"
  const [manualCode, setManualCode] = useState("");
  const [barcode, setBarcode] = useState("");
  const [source, setSource] = useState("");
  const [existingProduct, setExistingProduct] = useState(null);
  const [createdProductId, setCreatedProductId] = useState("");
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [batchForm, setBatchForm] = useState(EMPTY_BATCH);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.data,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => (await api.get("/suppliers")).data.data,
  });

  const lookupMutation = useMutation({
    mutationFn: async (code) =>
      (await api.get(`/products/barcode/${encodeURIComponent(code)}`)).data.data,
    onSuccess: (result) => {
      setBarcode(result.barcode);
      setSource(result.source);
      setCreatedProductId("");
      setBatchForm(EMPTY_BATCH);

      if (result.source === "catalog") {
        setExistingProduct(result.product);
        setProductForm(EMPTY_PRODUCT);
      } else {
        const suggestion = result.suggestion || {};
        setExistingProduct(null);
        setProductForm({
          ...EMPTY_PRODUCT,
          name: suggestion.name || "",
          description: suggestion.description || "",
          unit: suggestion.unit || "",
          sku: result.barcode.toUpperCase(),
        });
      }
      setStep("details");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      let productId = existingProduct?._id || createdProductId;

      // Step 1: create the product once. If step 2 fails the product is kept,
      // and a retry skips straight to stock-in instead of creating a duplicate.
      if (!productId) {
        const res = await api.post("/products", {
          ...productForm,
          barcode,
          reorderLevel: Number(productForm.reorderLevel) || 0,
        });
        productId = res.data.data._id;
        setCreatedProductId(productId);
      }

      // Step 2: receive the stock (creates the batch and the movement).
      return api.post("/stock/in", {
        productId,
        supplierId: batchForm.supplierId,
        batchNumber: batchForm.batchNumber,
        quantity: Number(batchForm.quantity),
        unitCost: Number(batchForm.unitCost || 0),
        expiryDate: batchForm.expiryDate,
        reason: batchForm.reason,
      });
    },
    onSuccess: () => {
      ["products", "batches", "movements", "dashboard", "reports", "alerts"].forEach(
        (key) => queryClient.invalidateQueries({ queryKey: [key] }),
      );
      toast.success("Stock received. Ready for the next scan.");
      resetAll();
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  function resetAll() {
    setStep("scan");
    setManualCode("");
    setBarcode("");
    setSource("");
    setExistingProduct(null);
    setCreatedProductId("");
    setProductForm(EMPTY_PRODUCT);
    setBatchForm(EMPTY_BATCH);
    lookupMutation.reset();
  }

  function updateProduct(field, value) {
    setProductForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateBatch(field, value) {
    setBatchForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleManualLookup(event) {
    event.preventDefault();
    if (manualCode.trim()) lookupMutation.mutate(manualCode.trim());
  }

  function handleSubmit(event) {
    event.preventDefault();
    saveMutation.mutate();
  }

  const isNewProduct = !existingProduct;
  const productSaved = Boolean(createdProductId);
  const needsExpiry = isNewProduct
    ? productForm.expiryTracking
    : existingProduct?.expiryTracking;
  const canAddProducts = isOwner || productSaved;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Scan &amp; Receive</h1>
        <p className="text-sm text-slate-500">
          Scan a barcode to fill in product details, then confirm the batch.
        </p>
      </div>

      {step === "scan" && (
        <Card>
          <CardContent className="space-y-5 p-4 sm:p-6">
            <BarcodeScanner
              active={!lookupMutation.isPending}
              onDetected={(code) => lookupMutation.mutate(code)}
            />

            <form onSubmit={handleManualLookup} className="flex gap-2">
              <Input
                placeholder="Or type / paste a barcode"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                inputMode="numeric"
                aria-label="Barcode"
              />
              <Button type="submit" variant="outline" disabled={lookupMutation.isPending}>
                <Search className="h-4 w-4" />
                Look up
              </Button>
            </form>

            {lookupMutation.isPending && (
              <p className="text-sm text-slate-500">Looking up barcode...</p>
            )}
          </CardContent>
        </Card>
      )}

      {step === "details" && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardContent className="space-y-5 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                  <ScanBarcode className="h-4 w-4" />
                  <span>{barcode}</span>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={resetAll}>
                  <RotateCcw className="h-4 w-4" />
                  Scan another
                </Button>
              </div>

              <p
                className={
                  source === "external"
                    ? "rounded-md bg-amber-50 p-3 text-sm text-amber-800"
                    : "rounded-md bg-slate-50 p-3 text-sm text-slate-600"
                }
              >
                {SOURCE_MESSAGES[source]}
              </p>

              {!isOwner && isNewProduct && !productSaved && (
                <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                  Only an owner can add new products. Ask an owner to scan this item
                  once, then you can receive stock for it.
                </p>
              )}

              {existingProduct ? (
                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-slate-500">Product</p>
                    <p className="font-medium text-slate-900">{existingProduct.name}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">SKU</p>
                    <p className="font-medium text-slate-900">{existingProduct.sku}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Unit</p>
                    <p className="font-medium text-slate-900">{existingProduct.unit}</p>
                  </div>
                  {isOwner && (
                    <Link
                      to={`/products/${existingProduct._id}/edit`}
                      className="text-brand-700 underline sm:col-span-3"
                    >
                      Something wrong? Edit this product
                    </Link>
                  )}
                </div>
              ) : (
                <fieldset
                  disabled={!canAddProducts || productSaved}
                  className="grid grid-cols-1 gap-5 sm:grid-cols-2"
                >
                  <legend className="mb-3 text-sm font-semibold text-slate-900">
                    New product details (editable)
                  </legend>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="name">Product name</Label>
                    <Input
                      id="name"
                      value={productForm.name}
                      onChange={(e) => updateProduct("name", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sku">SKU</Label>
                    <Input
                      id="sku"
                      value={productForm.sku}
                      onChange={(e) => updateProduct("sku", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unit">Unit</Label>
                    <Input
                      id="unit"
                      placeholder="kg / liter / piece"
                      value={productForm.unit}
                      onChange={(e) => updateProduct("unit", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="categoryId">Category</Label>
                    <select
                      id="categoryId"
                      className={SELECT_CLASS}
                      value={productForm.categoryId}
                      onChange={(e) => updateProduct("categoryId", e.target.value)}
                      required
                    >
                      <option value="">Select category...</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reorderLevel">Reorder level</Label>
                    <Input
                      id="reorderLevel"
                      type="number"
                      min="0"
                      value={productForm.reorderLevel}
                      onChange={(e) => updateProduct("reorderLevel", e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2 sm:col-span-2">
                    <input
                      id="expiryTracking"
                      type="checkbox"
                      checked={productForm.expiryTracking}
                      onChange={(e) => updateProduct("expiryTracking", e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <Label htmlFor="expiryTracking">Track expiry dates for this product</Label>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      rows={2}
                      value={productForm.description}
                      onChange={(e) => updateProduct("description", e.target.value)}
                    />
                  </div>
                </fieldset>
              )}

              {productSaved && (
                <p className="text-sm text-green-700">
                  Product saved. Fix the batch details below and press Receive Stock again.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="grid grid-cols-1 gap-5 p-4 sm:grid-cols-2 sm:p-6">
              <h2 className="text-sm font-semibold text-slate-900 sm:col-span-2">
                Batch details
              </h2>
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={batchForm.quantity}
                  onChange={(e) => updateBatch("quantity", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unitCost">Unit cost</Label>
                <Input
                  id="unitCost"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={batchForm.unitCost}
                  onChange={(e) => updateBatch("unitCost", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expiryDate">
                  Expiry date {needsExpiry ? "(required)" : ""}
                </Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={batchForm.expiryDate}
                  onChange={(e) => updateBatch("expiryDate", e.target.value)}
                  required={needsExpiry}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="batchNumber">Batch number</Label>
                <Input
                  id="batchNumber"
                  value={batchForm.batchNumber}
                  onChange={(e) => updateBatch("batchNumber", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supplierId">Supplier (optional)</Label>
                <select
                  id="supplierId"
                  className={SELECT_CLASS}
                  value={batchForm.supplierId}
                  onChange={(e) => updateBatch("supplierId", e.target.value)}
                >
                  <option value="">Select supplier...</option>
                  {suppliers.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Reason</Label>
                <Input
                  id="reason"
                  value={batchForm.reason}
                  onChange={(e) => updateBatch("reason", e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={saveMutation.isPending || !canAddProducts}>
                  <ArrowDownCircle className="h-4 w-4" />
                  {saveMutation.isPending ? "Saving..." : "Receive Stock"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  );
}

export default ScanReceive;
