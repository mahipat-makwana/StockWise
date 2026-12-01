import { createHash } from "crypto";
import AuditLog from "../models/AuditLog.js";
import AuditHead from "../models/AuditHead.js";

export async function appendAudit({ businessId, actorId, action, warehouseId = null, entityType = "", entityId = null, before = null, after = null, reason = "", ipAddress = "", session }) {
  const head = await AuditHead.findOneAndUpdate({ businessId }, { $inc: { sequence: 1 } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, session });
  const sequence = head.sequence;
  const prevHash = head.latestHash || "0".repeat(64);
  const createdAt = new Date();
  const body = JSON.stringify({ businessId: String(businessId), sequence, actorId: String(actorId || ""), action, warehouseId: String(warehouseId || ""), entityType, entityId: String(entityId || ""), before, after, reason, createdAt: createdAt.toISOString() });
  const rowHash = createHash("sha256").update(`${prevHash}|${body}`).digest("hex");
  const [row] = await AuditLog.create([{ businessId, sequence, actorId, action, warehouseId, entityType, entityId, before, after, reason, ipAddress, prevHash, rowHash, created_at: createdAt }], { session });
  head.latestHash = rowHash;
  await head.save({ session });
  return row;
}
