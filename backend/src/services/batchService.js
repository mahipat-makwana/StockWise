import mongoose from "mongoose";
import Product from "../models/Product.js";
import Supplier from "../models/Supplier.js";
import Batch from "../models/Batch.js";
import { resolveWarehouse } from "./warehouseAccess.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid batch ID");
  }
}

// Retained existing creation service.
// For normal inventory receiving, use stockInService instead.
async function createBatch(batchData, businessId) {
  const product = await Product.findOne({
    _id: batchData.productId,
    businessId,
  });

  if (!product) {
    throw createError(
      "Product not found or does not belong to this business",
      404,
    );
  }

  if (batchData.supplierId) {
    const supplier = await Supplier.findOne({
      _id: batchData.supplierId,
      businessId,
    });

    if (!supplier) {
      throw createError(
        "Supplier not found or does not belong to this business",
        404,
      );
    }
  }

  const warehouseId = await resolveWarehouse(businessId, batchData.warehouseId, null);
  return await Batch.create({
    ...batchData,
    businessId,
    warehouseId,
  });
}

async function getAllBatches(businessId, filters = {}) {
  const query = { businessId };
  if (filters.warehouseId) query.warehouseId = filters.warehouseId;

  if (filters.productId) {
    if (!mongoose.isValidObjectId(filters.productId)) {
      throw createError("Invalid product ID");
    }

    query.productId = filters.productId;
  }

  if (filters.supplierId) {
    if (!mongoose.isValidObjectId(filters.supplierId)) {
      throw createError("Invalid supplier ID");
    }

    query.supplierId = filters.supplierId;
  }

  return await Batch.find(query)
    .populate("productId", "name sku unit")
    .populate("supplierId", "name phone")
    .sort({ receivedAt: -1 });
}

async function getBatchById(batchId, businessId, warehouseId) {
  validateId(batchId);

  return await Batch.findOne({
    _id: batchId,
    businessId,
    ...(warehouseId ? { warehouseId } : {}),
  })
    .populate("productId", "name sku unit")
    .populate("supplierId", "name phone");
}

export { getAllBatches, getBatchById };

export default createBatch;
