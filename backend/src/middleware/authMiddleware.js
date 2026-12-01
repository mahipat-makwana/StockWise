import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Warehouse from "../models/Warehouse.js";

async function protect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== "string") {
    return res.status(401).json({
      success: false,
      message: "Authorization header missing",
    });
  }
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return res.status(401).json({
      success: false,
      message: "Invalid authorization header",
    });
  }

  const token = parts[1];

  if (!process.env.JWT_ACCESS_SECRET) {
    return res.status(500).json({
      success: false,
      message: "Authentication configuration error",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }

  if (
    !decoded.userId ||
    !decoded.businessId ||
    !decoded.role ||
    !["owner", "staff", "manager", "auditor"].includes(decoded.role) ||
    (decoded.tokenVersion !== undefined && !Number.isInteger(decoded.tokenVersion))
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid token payload",
    });
  }

  try {
    const user = await User.findById(decoded.userId)
      .select("isActive tokenVersion warehouseId")
      .lean();
    const tokenVersion = decoded.tokenVersion ?? 0;
    const currentTokenVersion = user?.tokenVersion ?? 0;
    if (
      !user ||
      user.isActive === false ||
      tokenVersion !== currentTokenVersion
    ) {
      return res.status(401).json({
        success: false,
        message: "Account is inactive or no longer available",
      });
    }

    req.user = {
      userId: decoded.userId,
      businessId: decoded.businessId,
      role: decoded.role,
      warehouseId: user.warehouseId?.toString() || null,
    };
    if (req.user.warehouseId && ["staff", "manager"].includes(req.user.role)) {
      const assignedWarehouse = await Warehouse.findOne({ _id: req.user.warehouseId, businessId: decoded.businessId, isActive: true }).select("_id").lean();
      if (!assignedWarehouse) return res.status(403).json({ success: false, message: "Assigned warehouse is unavailable" });
      req.user.activeWarehouseId = assignedWarehouse._id.toString();
    } else if (req.headers["x-warehouse-id"]) {
      const selectedWarehouse = await Warehouse.findOne({ _id: req.headers["x-warehouse-id"], businessId: decoded.businessId, isActive: true }).select("_id").lean();
      if (!selectedWarehouse) return res.status(403).json({ success: false, message: "Selected warehouse is unavailable" });
      req.user.activeWarehouseId = selectedWarehouse._id.toString();
    } else {
      req.user.activeWarehouseId = null;
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
      });
    }
    return next();
  };
}

export { protect, authorizeRoles };
