import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      required: true,
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // Optional EAN/UPC/Code128 value printed on the pack. Left unset (not "")
    // when a product has no barcode so the partial unique index below ignores it.
    barcode: {
      type: String,
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },
    unit: {
      type: String,
      required: true,
    },
    reorderLevel: {
      type: Number,
      min: 0,
      default: 0,
    },
    expiryTracking: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

productSchema.index({ businessId: 1, sku: 1 }, { unique: true });
productSchema.index(
  { businessId: 1, barcode: 1 },
  { unique: true, partialFilterExpression: { barcode: { $type: "string" } } },
);

const Product = mongoose.model("Product", productSchema);
export default Product;
