import mongoose from "mongoose";
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
  sequence: { type: Number, required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  action: { type: String, required: true },
  warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", default: null },
  entityType: { type: String, default: "" },
  entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  before: mongoose.Schema.Types.Mixed,
  after: mongoose.Schema.Types.Mixed,
  reason: { type: String, default: "" },
  ipAddress: { type: String, default: "" },
  prevHash: { type: String, required: true },
  rowHash: { type: String, required: true },
}, { timestamps: { createdAt: "created_at", updatedAt: false } });
schema.index({ businessId: 1, sequence: 1 }, { unique: true });
schema.index({ businessId: 1, created_at: -1 });
schema.pre("save", function () { if (!this.isNew) throw new Error("Audit records are immutable"); });
schema.pre(["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "deleteOne", "deleteMany", "findOneAndDelete"], function () { throw new Error("Audit records are immutable"); });
export default mongoose.model("AuditLog", schema);
