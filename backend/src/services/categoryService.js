import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Invalid category ID");
    error.statusCode = 400;
    throw error;
  }
}

async function createCategory(businessId, categoryData) {
  const { name, description } = categoryData || {};

  if (typeof name !== "string" || !name.trim()) {
    throw badRequest("Category name is required");
  }

  const category = await Category.create({
    name: name.trim(),
    description: typeof description === "string" ? description.trim() : "",
    businessId,
  });

  return category;
}

async function getAllCategories(businessId) {
  return await Category.find({ businessId }).sort({ name: 1 });
}

async function getCategoryById(categoryId, businessId) {
  validateId(categoryId);

  return await Category.findOne({
    _id: categoryId,
    businessId,
  });
}

async function updateCategory(categoryId, businessId, updateData) {
  validateId(categoryId);

  const allowedFields = ["name", "description"];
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
    throw badRequest("Category name cannot be empty");
  }

  if (typeof updates.name === "string") {
    updates.name = updates.name.trim();
  }

  if (typeof updates.description === "string") {
    updates.description = updates.description.trim();
  }

  return await Category.findOneAndUpdate(
    { _id: categoryId, businessId },
    { $set: updates },
    { new: true, runValidators: true },
  );
}

async function deleteCategory(categoryId, businessId) {
  validateId(categoryId);

  const category = await Category.findOne({
    _id: categoryId,
    businessId,
  });

  if (!category) {
    return null;
  }

  const productExists = await Product.exists({
    categoryId,
    businessId,
  });

  if (productExists) {
    const error = new Error(
      "Cannot delete category because products are assigned to it",
    );
    error.statusCode = 409;
    throw error;
  }

  await Category.deleteOne({
    _id: categoryId,
    businessId,
  });

  return category;
}

export {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
};
