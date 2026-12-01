import Product from "../models/Product.js";
import Batch from "../models/Batch.js";
import Alert from "../models/Alert.js";
import Warehouse from "../models/Warehouse.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function generateInventoryAlerts(businessId, nearExpiryDays = 30) {
  if (!Number.isInteger(nearExpiryDays) || nearExpiryDays < 0) {
    throw createError("Near-expiry days must be a non-negative integer");
  }

  const products = await Product.find({ businessId }).lean();

  const warehouses = await Warehouse.find({ businessId, isActive: true }).lean();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nearExpiryLimit = new Date(today);
  nearExpiryLimit.setDate(nearExpiryLimit.getDate() + nearExpiryDays);

  const currentAlerts = new Map();

  // Calculate low-stock and expiry alerts independently for every warehouse.
  for (const warehouse of warehouses) {
    const batches = await Batch.find({ businessId, warehouseId: warehouse._id, remainingQty: { $gt: 0 } }).lean();
    for (const product of products) {
    const productBatches = batches.filter(
      (batch) => batch.productId.toString() === product._id.toString(),
    );

    // Available stock excludes expired batches.
    const availableQty = productBatches.reduce((total, batch) => {
      if (!batch.expiryDate) {
        return total + batch.remainingQty;
      }

      const expiryDate = new Date(batch.expiryDate);
      expiryDate.setHours(0, 0, 0, 0);

      return expiryDate >= today ? total + batch.remainingQty : total;
    }, 0);

    // 1. Low-stock alert
    if (availableQty <= product.reorderLevel) {
      const alertKey = `low_stock:${warehouse._id}:${product._id}`;

      currentAlerts.set(alertKey, {
        businessId,
        warehouseId: warehouse._id,
        productId: product._id,
        batchId: null,
        alertKey,
        type: "low_stock",
        message: `${product.name} has low stock. Available quantity: ${availableQty}. Reorder level: ${product.reorderLevel}.`,
        status: "active",
      });
    }

    // 2. Near-expiry and expired-stock alerts
    for (const batch of productBatches) {
      if (!batch.expiryDate) {
        continue;
      }

      const expiryDate = new Date(batch.expiryDate);
      expiryDate.setHours(0, 0, 0, 0);

      if (expiryDate < today) {
        const alertKey = `expired_stock:${warehouse._id}:${batch._id}`;

        currentAlerts.set(alertKey, {
          businessId,
          warehouseId: warehouse._id,
          productId: product._id,
          batchId: batch._id,
          alertKey,
          type: "expired_stock",
          message: `${product.name} has ${batch.remainingQty} expired units in batch ${batch.batchNumber || batch._id}.`,
          status: "active",
        });
      } else if (expiryDate <= nearExpiryLimit) {
        const alertKey = `near_expiry:${warehouse._id}:${batch._id}`;

        currentAlerts.set(alertKey, {
          businessId,
          warehouseId: warehouse._id,
          productId: product._id,
          batchId: batch._id,
          alertKey,
          type: "near_expiry",
          message: `${product.name} has ${batch.remainingQty} units nearing expiry in batch ${batch.batchNumber || batch._id}.`,
          status: "active",
        });
      }
    }
  }
  }

  // Insert new alerts and refresh alerts that have not been dismissed.
  for (const alert of currentAlerts.values()) {
    const existingAlert = await Alert.findOne({ businessId, alertKey: alert.alertKey });
    if (!existingAlert) {
      await Alert.create(alert);
      continue;
    }

    existingAlert.productId = alert.productId;
    existingAlert.warehouseId = alert.warehouseId;
    existingAlert.batchId = alert.batchId;
    existingAlert.type = alert.type;
    existingAlert.message = alert.message;
    // A user-dismissed alert stays dismissed while its condition persists.
    // When the condition clears below, dismissal resets for a future recurrence.
    if (!existingAlert.dismissed) existingAlert.status = "active";
    await existingAlert.save();
  }

  // Resolve active alerts that are no longer applicable.
  const staleAlertFilter = {
    businessId,
  };

  if (currentAlerts.size > 0) {
    staleAlertFilter.alertKey = {
      $nin: [...currentAlerts.keys()],
    };
  }

  const resolutionResult = await Alert.updateMany(staleAlertFilter, {
    $set: { status: "resolved", dismissed: false },
  });

  return {
    generated: currentAlerts.size,
    resolved: resolutionResult.modifiedCount,
    alerts: await Alert.find({
      businessId,
      status: "active",
    }).sort({ created_at: -1 }),
  };
}

export default generateInventoryAlerts;
