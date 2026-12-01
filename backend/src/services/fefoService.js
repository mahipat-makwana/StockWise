import Product from "../models/Product.js";
import Batch from "../models/Batch.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function allocateStockFEFO({ productId, quantity, warehouseId }, businessId, session) {
  // Validate requested quantity
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createError("Quantity must be greater than zero", 400);
  }

  // Validate product ownership
  const product = await Product.findOne({
    _id: productId,
    businessId,
  }).session(session);

  if (!product) {
    throw createError(
      "Product not found or does not belong to this business",
      404,
    );
  }

  // Find batches with available stock
  const batches = await Batch.find({
    productId,
    businessId,
    warehouseId,
    remainingQty: { $gt: 0 },
  })
    .session(session)
    .lean();

  // Start of the current local day
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Exclude expired batches
  const eligibleBatches = batches.filter((batch) => {
    if (!batch.expiryDate) {
      return true;
    }

    const expiryDate = new Date(batch.expiryDate);
    expiryDate.setHours(0, 0, 0, 0);

    return expiryDate >= today;
  });

  // Sort batches:
  // 1. Earliest expiry first
  // 2. Batches without expiry dates last
  // 3. Earlier received batches first when expiry dates match
  eligibleBatches.sort((a, b) => {
    const aNoExpiry = !a.expiryDate;
    const bNoExpiry = !b.expiryDate;

    if (aNoExpiry !== bNoExpiry) {
      return aNoExpiry ? 1 : -1;
    }

    if (!aNoExpiry) {
      const expiryDifference = new Date(a.expiryDate) - new Date(b.expiryDate);

      if (expiryDifference !== 0) {
        return expiryDifference;
      }
    }

    return new Date(a.receivedAt) - new Date(b.receivedAt);
  });

  // Calculate total eligible stock
  const totalAvailable = eligibleBatches.reduce(
    (total, batch) => total + batch.remainingQty,
    0,
  );

  if (totalAvailable < quantity) {
    throw createError("Insufficient non-expired stock", 409);
  }

  // Allocate requested quantity using FEFO
  let remainingQuantity = quantity;
  const allocations = [];

  for (const batch of eligibleBatches) {
    if (remainingQuantity <= 0) {
      break;
    }

    const allocatedQuantity = Math.min(batch.remainingQty, remainingQuantity);

    allocations.push({
      batchId: batch._id,
      quantity: allocatedQuantity,
    });

    remainingQuantity -= allocatedQuantity;
  }

  return allocations;
}

export default allocateStockFEFO;
