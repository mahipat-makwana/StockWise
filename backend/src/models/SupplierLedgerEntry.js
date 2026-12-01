import mongoose from "mongoose";
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
  purchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseOrder", default: null },
  type: { type: String, enum: ["invoice", "payment", "adjustment"], required: true },
  amount: { type: Number, required: true },
  note: { type: String, trim: true, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });
schema.index({ businessId:  1, supplierId: 1, created_at: -1 });
schema.pre("save", function () { if (!this.isNew) throw new Error("Supplier ledger entries are immutable; record a correcting entry"); });
schema.pre(["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "deleteOne", "deleteMany", "findOneAndDelete"], function () { throw new Error("Supplier ledger entries are immutable"); });
export default mongoose.model("SupplierLedgerEntry", schema);
