import stockIn from "../services/stockInService.js";
import stockOut from "../services/stockOutService.js";
import stockAdjustment from "../services/stockAdjustmentService.js";
import { getStockMovements } from "../services/stockMovementService.js";
import { refreshBusinessInventoryAlerts } from "../services/inventoryAlertScheduler.js";

async function stockInController(req, res, next) {
  try {
    const result = await stockIn(
      { ...req.body, warehouseId: req.user.warehouseId || req.user.activeWarehouseId || req.body.warehouseId, user: req.user, ipAddress: req.ip },
      req.user.businessId,
      req.user.userId,
    );
    await refreshBusinessInventoryAlerts(req.user.businessId);

    return res.status(201).json({
      success: true,
      message: "Stock received successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function stockOutController(req, res, next) {
  try {
    const result = await stockOut(
      { ...req.body, warehouseId: req.user.warehouseId || req.user.activeWarehouseId || req.body.warehouseId, user: req.user, ipAddress: req.ip },
      req.user.businessId,
      req.user.userId,
    );
    await refreshBusinessInventoryAlerts(req.user.businessId);

    return res.status(200).json({
      success: true,
      message: "Stock issued successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function stockAdjustmentController(req, res, next) {
  try {
    const movement = await stockAdjustment(
      { ...req.body, warehouseId: req.user.warehouseId || req.user.activeWarehouseId || req.body.warehouseId, user: req.user, ipAddress: req.ip },
      req.user.businessId,
      req.user.userId,
    );
    await refreshBusinessInventoryAlerts(req.user.businessId);

    return res.status(200).json({
      success: true,
      message: "Stock adjusted successfully",
      data: movement,
    });
  } catch (error) {
    return next(error);
  }
}

async function getStockHistory(req, res, next) {
  try {
    const movements = await getStockMovements(req.user.businessId, {
      productId: req.query.productId,
      type: req.query.type,
      warehouseId: req.user.warehouseId || req.user.activeWarehouseId || req.query.warehouseId,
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

export {
  stockInController,
  stockOutController,
  stockAdjustmentController,
  getStockHistory,
};
