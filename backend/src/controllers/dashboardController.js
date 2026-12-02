import getDashboardStats from "../services/dashboardService.js";
import { parseNonNegativeInteger } from "../utils/queryValidation.js";

async function getDashboard(req, res, next) {
  try {
    const nearExpiryDays = parseNonNegativeInteger(
      req.query.nearExpiryDays,
      "nearExpiryDays",
    );
    const dashboard = await getDashboardStats(
      req.user.businessId,
      nearExpiryDays,
      req.user.warehouseId || req.user.activeWarehouseId || undefined,
      req.user.role === "owner",
    );

    return res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    return next(error);
  }
}

export { getDashboard };
