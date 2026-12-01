import generateInventoryAlerts from "../services/alertService.js";
import {
  getAlerts as listAlerts,
  resolveAlert,
} from "../services/alertManagementService.js";

async function generate(req, res, next) {
  try {
    const rawDays = req.query.nearExpiryDays;
    let nearExpiryDays = 30;

    if (rawDays !== undefined) {
      if (typeof rawDays !== "string" || !/^\d+$/.test(rawDays)) {
        return res.status(400).json({
          success: false,
          message: "nearExpiryDays must be a non-negative integer",
        });
      }

      nearExpiryDays = Number(rawDays);
      if (!Number.isSafeInteger(nearExpiryDays)) {
        return res.status(400).json({
          success: false,
          message: "nearExpiryDays must be a non-negative integer",
        });
      }
    }

    const result = await generateInventoryAlerts(
      req.user.businessId,
      nearExpiryDays,
    );

    return res.status(200).json({
      success: true,
      message: "Inventory alerts generated successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function getAll(req, res, next) {
  try {
    const alerts = await listAlerts(req.user.businessId, {
      type: req.query.type,
      status: req.query.status,
      warehouseId: req.user.warehouseId || req.user.activeWarehouseId || undefined,
    });

    return res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts,
    });
  } catch (error) {
    return next(error);
  }
}

async function resolve(req, res, next) {
  try {
    const alert = await resolveAlert(req.params.alertId, req.user.businessId, req.user.warehouseId || req.user.activeWarehouseId || undefined);

    return res.status(200).json({
      success: true,
      message: "Alert resolved successfully",
      data: alert,
    });
  } catch (error) {
    return next(error);
  }
}

export { generate, getAll, resolve };
