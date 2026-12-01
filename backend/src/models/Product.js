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
    reorderQuantity: { type: Number, min: 0, default: 0 },
    unitCost: { type: Number, min: 0, default: 0 },
    preferredSupplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", default: null },
    expiryTracking: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

productSchema.index({ businessId: 1, sku: 1 }, { unique: true });

const Product = mongoose.model("Product", productSchema);
export default Product;
