import mongoose from "mongoose";
import Warehouse from "../models/Warehouse.js";

export async function resolveWarehouse(businessId, requestedId, user, session) {
  const isAssignedUser = ["staff", "manager"].includes(user?.role) && Boolean(user.warehouseId);
  if (user?.role === "manager" && !user.warehouseId) throw Object.assign(new Error("Manager account has no assigned warehouse"), { statusCode: 403 });
  let warehouseId = isAssignedUser ? user.warehouseId : requestedId;
  const query = { businessId, isActive: true };
  if (warehouseId) {
    if (!mongoose.isValidObjectId(warehouseId)) throw Object.assign(new Error("Valid warehouse is required"), { statusCode: 400 });
    query._id = warehouseId;
  }
  const warehouse = await Warehouse.findOne(query).sort({ created_at: 1 }).session(session || null);
  if (!warehouse) throw Object.assign(new Error("Warehouse not found or unavailable"), { statusCode: 404 });
  return warehouse._id;
}

export function enforceWarehouse(user, requestedId) {
  if (["staff", "manager"].includes(user?.role) && user.warehouseId) return user.warehouseId;
  return requestedId || undefined;
}
