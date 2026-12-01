import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema(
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
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: ["stock_in", "stock_out", "adjustment"],
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: [0.01, "Quantity must be greater than zero"],
    },

    reason: {
      type: String,
      trim: true,
      required: true,
    },

    adjustmentDirection: {
      type: String,
      enum: ["increase", "decrease"],
      required: function () {
        return this.type === "adjustment";
      },
    },

    batchAllocations: [
      {
        batchId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Batch",
          required: true,
        },

        quantity: {
          type: Number,
          required: true,
          min: [0.01, "Batch quantity must be greater than zero"],
        },
      },
    ],
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
);

stockMovementSchema.index({
  businessId: 1,
  productId: 1,
  type: 1,
  created_at: -1,
});

// Create StockMovement model
const StockMovement = mongoose.model("StockMovement", stockMovementSchema);

export default StockMovement;
