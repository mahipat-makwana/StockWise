import mongoose from "mongoose";
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, unique: true },
  sequence: { type: Number, default: 0, min: 0 },
  latestHash: { type: String, default: "0".repeat(64) },
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });
export default mongoose.model("AuditHead", schema);
