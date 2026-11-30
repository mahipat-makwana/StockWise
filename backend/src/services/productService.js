import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";
import { normalizeBarcode } from "../utils/barcode.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid product ID");
  }
}

async function createProduct(productData, businessId) {
  const {
    name,
    sku,
    description,
    categoryId,
    unit,
    reorderLevel,
    expiryTracking,
    barcode,
  } = productData || {};

  if (!name?.trim() || !sku?.trim() || !unit?.trim() || !categoryId) {
    throw createError("Name, SKU, category and unit are required");
  }

  const normalizedBarcode = normalizeBarcode(barcode);

  if (!mongoose.isValidObjectId(categoryId)) {
    throw createError("Invalid category ID");
  }

  if (
    reorderLevel !== undefined &&
    (!Number.isFinite(reorderLevel) || reorderLevel < 0)
  ) {
    throw createError("Reorder level must be a non-negative number");
  }

  if (expiryTracking !== undefined && typeof expiryTracking !== "boolean") {
    throw createError("Expiry tracking must be true or false");
  }

  const category = await Category.findOne({
    _id: categoryId,
    businessId,
  });

  if (!category) {
    throw createError(
      "Category not found or does not belong to this business",
      404,
    );
  }

  return await Product.create({
    name: name.trim(),
    sku: sku.trim().toUpperCase(),
    description,
    categoryId,
    unit: unit.trim(),
    reorderLevel,
    expiryTracking,
    barcode: normalizedBarcode,
    businessId,
  });
}

async function getAllProducts(businessId) {
  return await Product.find({ businessId })
    .populate("categoryId", "name")
    .sort({ name: 1 });
}

async function getProductById(productId, businessId) {
  validateId(productId);

  return await Product.findOne({
    _id: productId,
    businessId,
  }).populate("categoryId", "name");
}

async function updateProduct(productId, businessId, updateData) {
  validateId(productId);

  const allowedFields = [
    "name",
    "sku",
    "description",
    "categoryId",
    "unit",
    "reorderLevel",
    "expiryTracking",
    "barcode",
  ];

  const updates = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(updateData || {}, field)) {
      updates[field] = updateData[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw createError("No valid fields provided for update");
  }

  if (
    Object.hasOwn(updates, "name") &&
    (typeof updates.name !== "string" || !updates.name.trim())
  ) {
    throw createError("Product name cannot be empty");
  }

  if (
    Object.hasOwn(updates, "sku") &&
    (typeof updates.sku !== "string" || !updates.sku.trim())
  ) {
    throw createError("SKU cannot be empty");
  }

  if (
    Object.hasOwn(updates, "unit") &&
    (typeof updates.unit !== "string" || !updates.unit.trim())
  ) {
    throw createError("Unit cannot be empty");
  }

  if (typeof updates.name === "string") {
    updates.name = updates.name.trim();
  }

  if (typeof updates.sku === "string") {
    updates.sku = updates.sku.trim().toUpperCase();
  }

  if (typeof updates.unit === "string") {
    updates.unit = updates.unit.trim();
  }

  if (
    Object.hasOwn(updates, "reorderLevel") &&
    (!Number.isFinite(updates.reorderLevel) || updates.reorderLevel < 0)
  ) {
    throw createError("Reorder level must be a non-negative number");
  }

  if (
    Object.hasOwn(updates, "expiryTracking") &&
    typeof updates.expiryTracking !== "boolean"
  ) {
    throw createError("Expiry tracking must be true or false");
  }

  if (updates.categoryId) {
    if (!mongoose.isValidObjectId(updates.categoryId)) {
      throw createError("Invalid category ID");
    }

    const category = await Category.findOne({
      _id: updates.categoryId,
      businessId,
    });

    if (!category) {
      throw createError(
        "Category not found or does not belong to this business",
        404,
      );
    }
  }

  const updateOperation = {};

  // A blank barcode removes the field so the partial unique index ignores it.
  if (Object.hasOwn(updates, "barcode")) {
    const barcode = normalizeBarcode(updates.barcode);
    if (barcode === undefined) {
      delete updates.barcode;
      updateOperation.$unset = { barcode: "" };
    } else {
      updates.barcode = barcode;
    }
  }

  if (Object.keys(updates).length > 0) {
    updateOperation.$set = updates;
  }

  return await Product.findOneAndUpdate(
    { _id: productId, businessId },
    updateOperation,
    { new: true, runValidators: true },
  ).populate("categoryId", "name");
}

async function deleteProduct(productId, businessId) {
  validateId(productId);

  const product = await Product.findOne({
    _id: productId,
    businessId,
  });

  if (!product) {
    return null;
  }

  const batchExists = await Batch.exists({
    productId,
    businessId,
  });

  const movementExists = await StockMovement.exists({
    productId,
    businessId,
  });

  if (batchExists || movementExists) {
    throw createError(
      "Cannot delete product because inventory batches or stock movements reference it",
      409,
    );
  }

  await Product.deleteOne({
    _id: productId,
    businessId,
  });

  return product;
}

export { getAllProducts, getProductById, updateProduct, deleteProduct };

export default createProduct;
