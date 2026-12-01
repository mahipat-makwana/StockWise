import mongoose from "mongoose";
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
async function getStockSummary(businessId, nearExpiryDays = 30, warehouseId) {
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
      ...(warehouseId ? { warehouseId } : {}),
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
async function getProductStockReport(businessId, warehouseId) {
  const [products, batches] = await Promise.all([
    Product.find({ businessId }).lean(),
    Batch.find({
      businessId,
      ...(warehouseId ? { warehouseId } : {}),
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
async function getBatchInventoryReport(businessId, warehouseId) {
  return Batch.find({ businessId, ...(warehouseId ? { warehouseId } : {}) })
    .populate("productId", "name sku")
    .populate("supplierId", "name")
    .sort({ receivedAt: -1 });
}

// 4. Expiry Report
async function getExpiryReport(businessId, nearExpiryDays = 30, warehouseId) {
  if (!Number.isInteger(nearExpiryDays) || nearExpiryDays < 0) {
    throw createError("Near-expiry days must be a non-negative integer");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nearExpiryLimit = new Date(today);
  nearExpiryLimit.setDate(nearExpiryLimit.getDate() + nearExpiryDays);

  const batches = await Batch.find({
    businessId,
    ...(warehouseId ? { warehouseId } : {}),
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
  const { type, startDate, endDate, warehouseId } = filters;

  const query = { businessId };
  if (warehouseId) query.warehouseId = warehouseId;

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

async function getProductDemandTrend(businessId, productId, days = 30, warehouseId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError("A valid product ID is required");
  }
  if (![7, 30, 90].includes(days)) {
    throw createError("Demand trend range must be 7, 30, or 90 days");
  }

  const product = await Product.findOne({ _id: productId, businessId })
    .select("name sku unit")
    .lean();

  if (!product) {
    throw createError("Product not found", 404);
  }

  const today = new Date();
  const endDate = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1),
  );
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - days);

  const movements = await StockMovement.aggregate([
    {
      $match: {
        businessId: new mongoose.Types.ObjectId(businessId),
        productId: product._id,
        ...(warehouseId ? { warehouseId: new mongoose.Types.ObjectId(warehouseId) } : {}),
        type: "stock_out",
        created_at: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m-%d",
            date: "$created_at",
            timezone: "UTC",
          },
        },
        quantity: { $sum: "$quantity" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const quantitiesByDate = new Map(
    movements.map((movement) => [movement._id, movement.quantity]),
  );
  const trend = Array.from({ length: days }, (_, index) => {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + index);
    const dateKey = date.toISOString().slice(0, 10);
    return { date: dateKey, quantity: quantitiesByDate.get(dateKey) || 0 };
  });

  return {
    product: {
      productId: product._id,
      name: product.name,
      sku: product.sku,
      unit: product.unit,
    },
    days,
    data: trend,
  };
}

export {
  getStockSummary,
  getProductStockReport,
  getBatchInventoryReport,
  getExpiryReport,
  getStockMovementReport,
  getProductDemandTrend,
};
