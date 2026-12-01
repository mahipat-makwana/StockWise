import bcrypt from "bcrypt";
import mongoose from "mongoose";
import RefreshToken from "../models/RefreshToken.js";
import User from "../models/User.js";
import Warehouse from "../models/Warehouse.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function listBusinessStaff(businessId) {
  return User.find({ businessId, role: { $in: ["staff", "manager", "auditor"] } })
    .select("name email role isActive warehouseId created_at")
    .populate("warehouseId", "name code")
    .sort({ name: 1 })
    .lean();
}

async function createBusinessStaff(businessId, staffData = {}) {
  const { name, email, password, role = "staff", warehouseId = null } = staffData;

  if (typeof name !== "string" || !name.trim()) {
    throw createError("Staff name is required");
  }
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw createError("A valid staff email is required");
  }
  if (typeof password !== "string" || password.length < 8) {
    throw createError("Initial password must be at least 8 characters long");
  }
  if (!["staff", "manager", "auditor"].includes(role)) throw createError("Choose staff, manager, or auditor");
  if (["staff", "manager"].includes(role)) {
    if (!mongoose.isValidObjectId(warehouseId)) throw createError("Staff and managers must be assigned exactly one warehouse");
    const warehouse = await Warehouse.findOne({ _id: warehouseId, businessId, isActive: true });
    if (!warehouse) throw createError("Select an active warehouse from this business");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const staff = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password: passwordHash,
    businessId,
    role,
    warehouseId: ["staff", "manager"].includes(role) ? warehouseId : null,
  });

  return {
    userId: staff._id,
    name: staff.name,
    email: staff.email,
    role: staff.role,
    isActive: staff.isActive,
    created_at: staff.created_at,
  };
}

async function deactivateBusinessStaff(businessId, staffId) {
  if (!mongoose.isValidObjectId(staffId)) {
    throw createError("A valid staff ID is required");
  }

  const staff = await User.findOne({
    _id: staffId,
    businessId,
    role: { $in: ["staff", "manager", "auditor"] },
    isActive: { $ne: false },
  });

  if (!staff) return null;

  staff.isActive = false;
  staff.tokenVersion = (staff.tokenVersion || 0) + 1;
  await staff.save();
  await RefreshToken.updateMany(
    { userId: staff._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  return {
    userId: staff._id,
    name: staff.name,
    email: staff.email,
  };
}

async function reactivateBusinessStaff(businessId, staffId, temporaryPassword) {
  if (!mongoose.isValidObjectId(staffId)) {
    throw createError("A valid staff ID is required");
  }
  if (typeof temporaryPassword !== "string" || temporaryPassword.length < 8) {
    throw createError("Temporary password must be at least 8 characters long");
  }
  if (Buffer.byteLength(temporaryPassword, "utf8") > 72) {
    throw createError("Temporary password cannot exceed 72 bytes");
  }

  const staff = await User.findOne({
    _id: staffId,
    businessId,
    role: { $in: ["staff", "manager", "auditor"] },
    isActive: false,
  }).select("+password");

  if (!staff) return null;
  if (await bcrypt.compare(temporaryPassword, staff.password)) {
    throw createError("Temporary password must be different from the previous password");
  }

  staff.password = await bcrypt.hash(temporaryPassword, 12);
  staff.isActive = true;
  staff.tokenVersion = (staff.tokenVersion || 0) + 1;
  await staff.save();
  await RefreshToken.updateMany(
    { userId: staff._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  return {
    userId: staff._id,
    name: staff.name,
    email: staff.email,
    isActive: staff.isActive,
  };
}

export {
  listBusinessStaff,
  createBusinessStaff,
  deactivateBusinessStaff,
  reactivateBusinessStaff,
};
