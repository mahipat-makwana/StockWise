import mongoose from "mongoose";
import Supplier from "../models/Supplier.js";
import Batch from "../models/Batch.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Invalid supplier ID");
    error.statusCode = 400;
    throw error;
  }
}

async function createSupplier(businessId, supplierData) {
  const { name, email, phone, address } = supplierData || {};

  if (typeof name !== "string" || !name.trim()) {
    throw badRequest("Supplier name is required");
  }

  if (typeof phone !== "string" || !/^\d{10}$/.test(phone.trim())) {
    throw badRequest("Supplier phone must contain exactly 10 digits");
  }

  const supplier = await Supplier.create({
    name: name.trim(),
    email: typeof email === "string" ? email.trim().toLowerCase() : "",
    phone: phone.trim(),
    address: typeof address === "string" ? address.trim() : "",
    businessId,
  });

  return supplier;
}

async function getAllSuppliers(businessId) {
  return await Supplier.find({ businessId }).sort({ name: 1 });
}

async function getSupplierById(supplierId, businessId) {
  validateId(supplierId);

  return await Supplier.findOne({
    _id: supplierId,
    businessId,
  });
}

async function updateSupplier(supplierId, businessId, updateData) {
  validateId(supplierId);

  const allowedFields = ["name", "email", "phone", "address"];
  const updates = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(updateData || {}, field)) {
      updates[field] = updateData[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw badRequest("No valid fields provided for update");
  }

  if (
    Object.prototype.hasOwnProperty.call(updates, "name") &&
    (typeof updates.name !== "string" || !updates.name.trim())
  ) {
    throw badRequest("Supplier name cannot be empty");
  }

  if (typeof updates.name === "string") {
    updates.name = updates.name.trim();
  }

  if (typeof updates.email === "string") {
    updates.email = updates.email.trim().toLowerCase();
  }

  if (typeof updates.phone === "string") {
    updates.phone = updates.phone.trim();
  }

  if (typeof updates.address === "string") {
    updates.address = updates.address.trim();
  }

  return await Supplier.findOneAndUpdate(
    { _id: supplierId, businessId },
    { $set: updates },
    { new: true, runValidators: true },
  );
}

async function deleteSupplier(supplierId, businessId) {
  validateId(supplierId);

  const supplier = await Supplier.findOne({
    _id: supplierId,
    businessId,
  });

  if (!supplier) {
    return null;
  }

  const batchExists = await Batch.exists({
    supplierId,
    businessId,
  });

  if (batchExists) {
    const error = new Error(
      "Cannot delete supplier because inventory batches reference it",
    );
    error.statusCode = 409;
    throw error;
  }

  await Supplier.deleteOne({
    _id: supplierId,
    businessId,
  });

  return supplier;
}

export {
  createSupplier,
  getAllSuppliers,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
};
