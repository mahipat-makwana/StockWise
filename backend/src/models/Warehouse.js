import mongoose from "mongoose";

const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  code: { type: String, required: true, trim: true, uppercase: true },
  name: { type: String, required: true, trim: true },
  address: { type: String, trim: true, default: "" },
  isActive: { type: Boolean, default: true },
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });
schema.index({ businessId: 1, code: 1 }, { unique: true });
export default mongoose.model("Warehouse", schema);
