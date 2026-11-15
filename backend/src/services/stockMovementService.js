import mongoose from "mongoose";
import Business from "../models/Business.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";

async function createStockMovement(movementData, businessId) {
  // Verify Business exists
  const business = await Business.findById(businessId);

  if (!business) {
    throw new Error("Business not found");
  }

  // Verify Product belongs to Business
  const product = await Product.findOne({
    _id: movementData.productId,
    businessId,
  });

  if (!product) {
    throw new Error("Product not found or does not belong to this business");
  }

  // Verify User belongs to Business
  const user = await User.findOne({
    _id: movementData.performedBy,
    businessId,
  });

  if (!user) {
    throw new Error("User not found or does not belong to this business");
  }

  // Validate all batch allocations
  for (const allocation of movementData.batchAllocations || []) {
    const batch = await Batch.findOne({
      _id: allocation.batchId,
      businessId,
      productId: movementData.productId,
    });

    if (!batch) {
      throw new Error(
        "Batch not found or does not belong to this business and product",
      );
    }
  }

  // Create movement after all validations
  const movement = await StockMovement.create({
    ...movementData,
    businessId,
  });

  return movement;
}

async function getStockMovements(businessId, filters = {}) {
  const query = { businessId };

  if (filters.productId) {
    if (!mongoose.isValidObjectId(filters.productId)) {
      const error = new Error("Invalid product ID");
      error.statusCode = 400;
      throw error;
    }
    query.productId = filters.productId;
  }

  if (filters.type) {
    const allowedTypes = ["stock_in", "stock_out", "adjustment"];
    if (!allowedTypes.includes(filters.type)) {
      const error = new Error("Invalid movement type");
      error.statusCode = 400;
      throw error;
    }
    query.type = filters.type;
  }

  return StockMovement.find(query)
    .populate("productId", "name sku unit")
    .populate("performedBy", "name email")
    .populate("batchAllocations.batchId", "batchNumber expiryDate")
    .sort({ created_at: -1 });
}

export { getStockMovements };
export default createStockMovement;
