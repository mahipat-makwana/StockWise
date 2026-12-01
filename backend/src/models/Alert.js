import mongoose from "mongoose";

const alertSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },

    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", default: null },

    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      default: null,
    },

    alertKey: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["low_stock", "near_expiry", "expired_stock"],
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["active", "resolved"],
      default: "active",
    },
    dismissed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
);

// Prevent duplicate alert records for the same business and issue.
alertSchema.index({ businessId: 1, alertKey: 1 }, { unique: true });

const Alert = mongoose.model("Alert", alertSchema);

export default Alert;
