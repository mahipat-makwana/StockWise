import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import Warehouse from "../models/Warehouse.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function getDashboardStats(
  businessId,
  nearExpiryDays = 30,
  warehouseId,
  includeAllWarehouses = false,
) {
  if (!Number.isInteger(nearExpiryDays) || nearExpiryDays < 0) {
    throw createError("Near-expiry days must be a non-negative integer");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nearExpiryLimit = new Date(today);
  nearExpiryLimit.setDate(nearExpiryLimit.getDate() + nearExpiryDays);

  const chartNow = new Date();
  const chartStart = new Date(Date.UTC(chartNow.getUTCFullYear(), chartNow.getUTCMonth() - 5, 1));
  const chartEnd = new Date(Date.UTC(chartNow.getUTCFullYear(), chartNow.getUTCMonth() + 1, 1));
  const chartWarehouseFilter = includeAllWarehouses ? {} : (warehouseId ? { warehouseId } : {});

  const [
    totalProducts,
    totalCategories,
    products,
    batches,
    recentMovements,
    chartBatches,
    categories,
    warehouses,
    purchaseOrders,
  ] = await Promise.all([
    Product.countDocuments({ businessId }),
    Category.countDocuments({ businessId }),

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

    Batch.find({
      businessId,
      ...chartWarehouseFilter,
      remainingQty: { $gt: 0 },
      $or: [
        { expiryDate: { $exists: false } },
        { expiryDate: null },
        { expiryDate: { $gte: today } },
      ],
    })
      .select("warehouseId productId remainingQty unitCost")
      .lean(),

    Category.find({ businessId }).select("_id name").sort({ name: 1 }).lean(),

    Warehouse.find({
      businessId,
      isActive: true,
      ...(includeAllWarehouses ? {} : (warehouseId ? { _id: warehouseId } : {})),
    })
      .select("_id name code")
      .sort({ name: 1 })
      .lean(),

    PurchaseOrder.find({
      businessId,
      ...chartWarehouseFilter,
      status: { $in: ["approved", "partially_received", "received"] },
      created_at: { $gte: chartStart, $lt: chartEnd },
    })
      .select("created_at items.quantityOrdered items.unitPrice")
      .lean(),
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

  const productById = new Map(products.map((product) => [String(product._id), product]));
  const stockValueByWarehouse = new Map();
  const stockValueByCategory = new Map();
  for (const batch of chartBatches) {
    const value = batch.remainingQty * batch.unitCost;
    const warehouseKey = String(batch.warehouseId);
    stockValueByWarehouse.set(
      warehouseKey,
      (stockValueByWarehouse.get(warehouseKey) || 0) + value,
    );

    if (!includeAllWarehouses && warehouseId && String(warehouseId) !== warehouseKey) continue;
    const product = productById.get(String(batch.productId));
    if (!product?.categoryId) continue;
    const categoryKey = String(product.categoryId);
    stockValueByCategory.set(
      categoryKey,
      (stockValueByCategory.get(categoryKey) || 0) + value,
    );
  }

  const monthFormatter = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
  const poSpendByMonth = new Map();
  for (let offset = 0; offset < 6; offset += 1) {
    const month = new Date(Date.UTC(chartNow.getUTCFullYear(), chartNow.getUTCMonth() - 5 + offset, 1));
    poSpendByMonth.set(month.toISOString().slice(0, 7), {
      month: month.toISOString().slice(0, 7),
      label: monthFormatter.format(month),
      value: 0,
    });
  }
  for (const order of purchaseOrders) {
    const monthKey = new Date(order.created_at).toISOString().slice(0, 7);
    const bucket = poSpendByMonth.get(monthKey);
    if (!bucket) continue;
    bucket.value += (order.items || []).reduce(
      (sum, item) => sum + item.quantityOrdered * item.unitPrice,
      0,
    );
  }

  const categoryById = new Map(categories.map((category) => [String(category._id), category.name]));
  const warehouseById = new Map(warehouses.map((warehouse) => [String(warehouse._id), warehouse]));
  const warehouseChartRows = [...stockValueByWarehouse.entries()]
    .map(([id, value]) => ({
      id,
      name: warehouseById.get(id)?.name || "Warehouse",
      value,
    }))
    .sort((a, b) => b.value - a.value);
  for (const warehouse of warehouses) {
    if (!warehouseChartRows.some((row) => row.id === String(warehouse._id))) {
      warehouseChartRows.push({ id: String(warehouse._id), name: warehouse.name, value: 0 });
    }
  }
  warehouseChartRows.sort((a, b) => b.value - a.value);
  const categoryChartRows = [...stockValueByCategory.entries()]
    .map(([id, value]) => ({ id, name: categoryById.get(id) || "Uncategorized", value }))
    .sort((a, b) => b.value - a.value);

  return {
    summary: {
      totalProducts,
      totalCategories,
      totalAvailableStock,
      lowStockProducts: lowStockProducts.length,
      nearExpiryBatches,
      expiredBatches,
      totalStockValue: chartBatches.reduce(
        (sum, batch) => sum + batch.remainingQty * batch.unitCost,
        0,
      ),
    },

    lowStockProducts,

    recentMovements,

    charts: {
      stockValueByWarehouse: warehouseChartRows,
      stockValueByCategory: categoryChartRows,
      purchaseOrderValueByMonth: [...poSpendByMonth.values()],
    },
  };
}

export default getDashboardStats;
