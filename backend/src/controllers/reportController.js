import {
  getBatchInventoryReport,
  getExpiryReport,
  getProductDemandTrend,
  getProductStockReport,
  getStockMovementReport,
  getStockSummary,
} from "../services/reportService.js";
import { parseNonNegativeInteger } from "../utils/queryValidation.js";

async function getSummary(req, res, next) {
  try {
    const nearExpiryDays = parseNonNegativeInteger(
      req.query.nearExpiryDays,
      "nearExpiryDays",
    );
    const report = await getStockSummary(req.user.businessId, nearExpiryDays, req.user.warehouseId || req.user.activeWarehouseId || undefined);

    return res.status(200).json({ success: true, data: report });
  } catch (error) {
    return next(error);
  }
}

async function getProducts(req, res, next) {
  try {
    const products = await getProductStockReport(req.user.businessId, req.user.warehouseId || req.user.activeWarehouseId || undefined);

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    return next(error);
  }
}

async function getBatches(req, res, next) {
  try {
    const batches = await getBatchInventoryReport(req.user.businessId, req.user.warehouseId || req.user.activeWarehouseId || undefined);

    return res.status(200).json({
      success: true,
      count: batches.length,
      data: batches,
    });
  } catch (error) {
    return next(error);
  }
}

async function getExpiry(req, res, next) {
  try {
    const nearExpiryDays = parseNonNegativeInteger(
      req.query.nearExpiryDays,
      "nearExpiryDays",
    );
    const report = await getExpiryReport(req.user.businessId, nearExpiryDays, req.user.warehouseId || req.user.activeWarehouseId || undefined);

    return res.status(200).json({
      success: true,
      expiredCount: report.expiredBatches.length,
      nearExpiryCount: report.nearExpiryBatches.length,
      data: report,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMovements(req, res, next) {
  try {
    const movements = await getStockMovementReport(req.user.businessId, {
      type: req.query.type,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      warehouseId: req.user.warehouseId || req.user.activeWarehouseId || undefined,
    });

    return res.status(200).json({
      success: true,
      count: movements.length,
      data: movements,
    });
  } catch (error) {
    return next(error);
  }
}

async function getDemandTrend(req, res, next) {
  try {
    const days = parseNonNegativeInteger(req.query.days, "days", 30);
    const trend = await getProductDemandTrend(
      req.user.businessId,
      req.query.productId,
      days,
      req.user.warehouseId || req.user.activeWarehouseId || undefined,
    );

    return res.status(200).json({ success: true, data: trend });
  } catch (error) {
    return next(error);
  }
}

export { getSummary, getProducts, getBatches, getExpiry, getMovements, getDemandTrend };
