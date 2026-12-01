import Alert from "../models/Alert.js";
import mongoose from "mongoose";

const VALID_TYPES = ["low_stock", "near_expiry", "expired_stock"];

const VALID_STATUSES = ["active", "resolved"];

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function getAlerts(businessId, filters = {}) {
  const { type, status, warehouseId } = filters;

  const query = { businessId };
  if (warehouseId) query.warehouseId = warehouseId;

  if (type) {
    if (!VALID_TYPES.includes(type)) {
      throw createError("Invalid alert type");
    }

    query.type = type;
  }

  if (status) {
    if (!VALID_STATUSES.includes(status)) {
      throw createError("Invalid alert status");
    }

    query.status = status;
  }

  return Alert.find(query).sort({ created_at: -1 });
}

async function resolveAlert(alertId, businessId, warehouseId) {
  if (!mongoose.isValidObjectId(alertId)) {
    throw createError("Invalid alert ID");
  }

  const alert = await Alert.findOneAndUpdate(
    {
      _id: alertId,
      businessId,
      ...(warehouseId ? { warehouseId } : {}),
      status: "active",
    },
    {
      $set: { status: "resolved", dismissed: true },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!alert) {
    throw createError("Active alert not found", 404);
  }

  return alert;
}

export { getAlerts, resolveAlert };
