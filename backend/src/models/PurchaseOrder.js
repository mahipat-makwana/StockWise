import mongoose from "mongoose";

const line = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  description: { type: String, trim: true, default: "" },
  quantityOrdered: { type: Number, required: true, min: 1 },
  quantityReceived: { type: Number, default: 0, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
}, { _id: true });
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
  poNumber: { type: String, required: true },
  status: { type: String, enum: ["draft", "submitted", "approved", "partially_received", "received", "cancelled"], default: "draft" },
  items: { type: [line], validate: { validator: a => a.length > 0, message: "At least one purchase order line is required" } },
  expectedDate: Date,
  notes: { type: String, trim: true, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  receivedAt: { type: Date, default: null },
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });
schema.index({ businessId: 1, poNumber: 1 }, { unique: true });
schema.virtual("totalAmount").get(function () { return this.items.reduce((sum, item) => sum + item.quantityOrdered * item.unitPrice, 0); });
export default mongoose.model("PurchaseOrder", schema);
