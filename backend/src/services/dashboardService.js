import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Supplier from "../models/Supplier.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function getDashboardStats(businessId, nearExpiryDays = 30, warehouseId) {
  if (!Number.isInteger(nearExpiryDays) || nearExpiryDays < 0) {
    throw createError("Near-expiry days must be a non-negative integer");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nearExpiryLimit = new Date(today);
  nearExpiryLimit.setDate(nearExpiryLimit.getDate() + nearExpiryDays);

  const [
    totalProducts,
    totalCategories,
    totalSuppliers,
    products,
    batches,
    recentMovements,
  ] = await Promise.all([
    Product.countDocuments({ businessId }),
    Category.countDocuments({ businessId }),
    Supplier.countDocuments({ businessId }),

    Product.find({ businessId }).lean(),

    Batch.find({
      businessId,
      ...(warehouseId ? { warehouseId } : {}),
      remainingQty: { $gt: 0 },
    }).lean(),

    StockMovement.find({ businessId, ...(warehouseId ? { warehouseId } : {}) })
      .sort({ created_at: -1 })
      .limit(5)
      .populate("productId", "name sku")
      .populate("performedBy", "name"),
  ]);

  let totalAvailableStock = 0;
  let nearExpiryBatches = 0;
  let expiredBatches = 0;

  const lowStockProducts = [];

  for (const product of products) {
    const productBatches = batches.filter(
      (batch) => batch.productId.toString() === product._id.toString(),
    );

    let availableQty = 0;

    for (const batch of productBatches) {
      if (!batch.expiryDate) {
        availableQty += batch.remainingQty;
        continue;
      }

      const expiryDate = new Date(batch.expiryDate);
      expiryDate.setHours(0, 0, 0, 0);

      if (expiryDate < today) {
        expiredBatches++;
      } else {
        availableQty += batch.remainingQty;

        if (expiryDate <= nearExpiryLimit) {
          nearExpiryBatches++;
        }
      }
    }

    totalAvailableStock += availableQty;

    if (availableQty <= product.reorderLevel) {
      lowStockProducts.push({
        productId: product._id,
        name: product.name,
        sku: product.sku,
        availableQty,
        reorderLevel: product.reorderLevel,
      });
    }
  }

  return {
    summary: {
      totalProducts,
      totalCategories,
      totalSuppliers,
      totalAvailableStock,
      lowStockProducts: lowStockProducts.length,
      nearExpiryBatches,
      expiredBatches,
    },

    lowStockProducts,

    recentMovements,
  };
}

export default getDashboardStats;
