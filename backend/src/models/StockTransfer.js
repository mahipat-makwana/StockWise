import mongoose from "mongoose";
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
  fromWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
  toWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  sourceBatchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  destinationBatchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  quantity: { type: Number, required: true, min: 1 },
  note: { type: String, trim: true, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });
schema.index({ businessId: 1, created_at: -1 });
export default mongoose.model("StockTransfer", schema);
