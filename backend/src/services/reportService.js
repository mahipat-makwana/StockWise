import Product from "../models/Product.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getDateRange(startDate, endDate) {
  if (!startDate && !endDate) {
    return {};
  }

  const range = {};

  if (startDate) {
    const start = new Date(startDate);

    if (typeof startDate !== "string" || Number.isNaN(start.getTime())) {
      throw createError("Invalid start date");
    }

    start.setHours(0, 0, 0, 0);
    range.$gte = start;
  }

  if (endDate) {
    const end = new Date(endDate);

    if (typeof endDate !== "string" || Number.isNaN(end.getTime())) {
      throw createError("Invalid end date");
    }

    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }

  if (range.$gte && range.$lte && range.$gte > range.$lte) {
    throw createError("Start date cannot be after end date");
  }

  return range;
}

// 1. Stock Summary Report
async function getStockSummary(businessId, nearExpiryDays = 30) {
  if (!Number.isInteger(nearExpiryDays) || nearExpiryDays < 0) {
    throw createError("Near-expiry days must be a non-negative integer");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nearExpiryLimit = new Date(today);
  nearExpiryLimit.setDate(nearExpiryLimit.getDate() + nearExpiryDays);

  const [totalProducts, batches] = await Promise.all([
    Product.countDocuments({ businessId }),
    Batch.find({
      businessId,
      remainingQty: { $gt: 0 },
    }).lean(),
  ]);

  let totalAvailableStock = 0;
  let expiredStock = 0;
  let nearExpiryStock = 0;

  for (const batch of batches) {
    if (!batch.expiryDate) {
      totalAvailableStock += batch.remainingQty;
      continue;
    }

    const expiryDate = new Date(batch.expiryDate);
    expiryDate.setHours(0, 0, 0, 0);

    if (expiryDate < today) {
      expiredStock += batch.remainingQty;
    } else {
      totalAvailableStock += batch.remainingQty;

      if (expiryDate <= nearExpiryLimit) {
        nearExpiryStock += batch.remainingQty;
      }
    }
  }

  return {
    totalProducts,
    totalAvailableStock,
    expiredStock,
    nearExpiryStock,
  };
}

// 2. Product-wise Stock Report
async function getProductStockReport(businessId) {
  const [products, batches] = await Promise.all([
    Product.find({ businessId }).lean(),
    Batch.find({
      businessId,
      remainingQty: { $gt: 0 },
    }).lean(),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return products.map((product) => {
    const productBatches = batches.filter(
      (batch) => batch.productId.toString() === product._id.toString(),
    );

    const availableQty = productBatches.reduce((total, batch) => {
      if (!batch.expiryDate) {
        return total + batch.remainingQty;
      }

      const expiryDate = new Date(batch.expiryDate);
      expiryDate.setHours(0, 0, 0, 0);

      return expiryDate >= today ? total + batch.remainingQty : total;
    }, 0);

    return {
      productId: product._id,
      name: product.name,
      sku: product.sku,
      unit: product.unit,
      availableQty,
      reorderLevel: product.reorderLevel,
      lowStock: availableQty <= product.reorderLevel,
    };
  });
}

// 3. Batch-wise Inventory Report
async function getBatchInventoryReport(businessId) {
  return Batch.find({ businessId })
    .populate("productId", "name sku")
    .populate("supplierId", "name")
    .sort({ receivedAt: -1 });
}

// 4. Expiry Report
async function getExpiryReport(businessId, nearExpiryDays = 30) {
  if (!Number.isInteger(nearExpiryDays) || nearExpiryDays < 0) {
    throw createError("Near-expiry days must be a non-negative integer");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nearExpiryLimit = new Date(today);
  nearExpiryLimit.setDate(nearExpiryLimit.getDate() + nearExpiryDays);

  const batches = await Batch.find({
    businessId,
    remainingQty: { $gt: 0 },
    expiryDate: { $exists: true, $ne: null },
  })
    .populate("productId", "name sku")
    .sort({ expiryDate: 1 });

  const expiredBatches = [];
  const nearExpiryBatches = [];

  for (const batch of batches) {
    const expiryDate = new Date(batch.expiryDate);
    expiryDate.setHours(0, 0, 0, 0);

    if (expiryDate < today) {
      expiredBatches.push(batch);
    } else if (expiryDate <= nearExpiryLimit) {
      nearExpiryBatches.push(batch);
    }
  }

  return {
    expiredBatches,
    nearExpiryBatches,
  };
}

// 5. Stock Movement History
async function getStockMovementReport(businessId, filters = {}) {
  const { type, startDate, endDate } = filters;

  const query = { businessId };

  if (type) {
    const validTypes = ["stock_in", "stock_out", "adjustment"];

    if (!validTypes.includes(type)) {
      throw createError("Invalid stock movement type");
    }

    query.type = type;
  }

  const dateRange = getDateRange(startDate, endDate);

  if (Object.keys(dateRange).length > 0) {
    query.created_at = dateRange;
  }

  return StockMovement.find(query)
    .populate("productId", "name sku")
    .populate("performedBy", "name")
    .sort({ created_at: -1 });
}

export {
  getStockSummary,
  getProductStockReport,
  getBatchInventoryReport,
  getExpiryReport,
  getStockMovementReport,
};
