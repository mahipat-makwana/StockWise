import User from "../models/User.js";
import {
  listBusinessStaff,
  createBusinessStaff,
  deactivateBusinessStaff,
  reactivateBusinessStaff,
} from "../services/staffService.js";
import { changeOwnPassword } from "../services/passwordService.js";

/**
 * GET /api/v1/users/me
 * Returns the authenticated user's profile (never includes the password hash).
 */
async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.userId)
      .populate("businessId", "name")
      .populate("warehouseId", "name")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.businessId?._id || !user.businessId.name) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        businessId: user.businessId._id,
        businessName: user.businessId.name,
        name: user.name,
        email: user.email,
        role: user.role,
        warehouseId: user.warehouseId?._id || user.warehouseId || null,
        warehouseName: user.warehouseId?.name || null,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getStaff(req, res, next) {
  try {
    const staff = await listBusinessStaff(req.user.businessId);
    return res.status(200).json({ success: true, count: staff.length, data: staff });
  } catch (error) {
    return next(error);
  }
}

async function createStaff(req, res, next) {
  try {
    const staff = await createBusinessStaff(req.user.businessId, req.body);
    return res.status(201).json({
      success: true,
      message: "Staff account created successfully",
      data: staff,
    });
  } catch (error) {
    return next(error);
  }
}

async function removeStaff(req, res, next) {
  try {
    const staff = await deactivateBusinessStaff(
      req.user.businessId,
      req.params.staffId,
    );

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff account not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Staff access removed successfully",
      data: staff,
    });
  } catch (error) {
    return next(error);
  }
}

async function reactivateStaff(req, res, next) {
  try {
    const staff = await reactivateBusinessStaff(
      req.user.businessId,
      req.params.staffId,
      req.body?.temporaryPassword,
    );

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Inactive staff account not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Staff access restored. Share the temporary password privately.",
      data: staff,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateMyPassword(req, res, next) {
  try {
    await changeOwnPassword(
      req.user.userId,
      req.user.businessId,
      req.body?.currentPassword,
      req.body?.newPassword,
    );
    return res.status(200).json({
      success: true,
      message: "Password changed. Please sign in again.",
    });
  } catch (error) {
    return next(error);
  }
}

export {
  getMe,
  getStaff,
  createStaff,
  removeStaff,
  reactivateStaff,
  updateMyPassword,
};
