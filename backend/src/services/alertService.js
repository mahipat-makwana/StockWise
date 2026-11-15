import Product from "../models/Product.js";
import Batch from "../models/Batch.js";
import Alert from "../models/Alert.js";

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

  const batches = await Batch.find({
    businessId,
    remainingQty: { $gt: 0 },
  }).lean();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nearExpiryLimit = new Date(today);
  nearExpiryLimit.setDate(nearExpiryLimit.getDate() + nearExpiryDays);

  const currentAlerts = new Map();

  // Create alerts for each product and its batches.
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
      const alertKey = `low_stock:${product._id}`;

      currentAlerts.set(alertKey, {
        businessId,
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
        const alertKey = `expired_stock:${batch._id}`;

        currentAlerts.set(alertKey, {
          businessId,
          productId: product._id,
          batchId: batch._id,
          alertKey,
          type: "expired_stock",
          message: `${product.name} has ${batch.remainingQty} expired units in batch ${batch.batchNumber || batch._id}.`,
          status: "active",
        });
      } else if (expiryDate <= nearExpiryLimit) {
        const alertKey = `near_expiry:${batch._id}`;

        currentAlerts.set(alertKey, {
          businessId,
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

  // Insert new alerts or reactivate previously resolved alerts.
  for (const alert of currentAlerts.values()) {
    await Alert.updateOne(
      {
        businessId,
        alertKey: alert.alertKey,
      },
      {
        $set: {
          productId: alert.productId,
          batchId: alert.batchId,
          type: alert.type,
          message: alert.message,
          status: "active",
        },
        $setOnInsert: {
          businessId,
          alertKey: alert.alertKey,
        },
      },
      { upsert: true },
    );
  }

  // Resolve active alerts that are no longer applicable.
  const activeAlertFilter = {
    businessId,
    status: "active",
  };

  if (currentAlerts.size > 0) {
    activeAlertFilter.alertKey = {
      $nin: [...currentAlerts.keys()],
    };
  }

  const resolutionResult = await Alert.updateMany(activeAlertFilter, {
    $set: { status: "resolved" },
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
