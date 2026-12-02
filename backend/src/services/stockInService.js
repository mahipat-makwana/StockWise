import mongoose from "mongoose";

import Product from "../models/Product.js";
import User from "../models/User.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";
import { resolveWarehouse } from "./warehouseAccess.js";
import { appendAudit } from "./auditWriter.js";
import { parseDateInput } from "../utils/parseDateInput.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function stockIn(stockData, businessId, performedBy) {
  if (!stockData || typeof stockData !== "object" || Array.isArray(stockData)) {
    throw createError("Stock data is required");
  }

  const { productId, quantity, unitCost, expiryDate, reason } = stockData;
  const parsedExpiryDate = parseDateInput(expiryDate);

  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Valid product ID is required");
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createError("Quantity must be greater than zero");
  }
  if (!Number.isFinite(unitCost) || unitCost < 0) {
    throw createError("Unit cost must be a non-negative number");
  }
  if (typeof reason !== "string" || !reason.trim()) {
    throw createError("Stock-in reason is required");
  }
  if (expiryDate && !parsedExpiryDate) {
    throw createError("Expiry date must be a valid date in YYYY-MM-DD or DD/MM/YYYY format");
  }

  const session = await mongoose.startSession();

  try {
    let createdBatch;
    let createdMovement;

    await session.withTransaction(async () => {
      // 1. Verify product ownership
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

      const user = await User.findOne({ _id: performedBy, businessId }).session(
        session,
      );
      const warehouseId = await resolveWarehouse(businessId, stockData.warehouseId, stockData.user, session);

      if (!user) {
        throw createError("User not found or does not belong to this business", 404);
      }

      // 2. Validate expiry date when product tracks expiry
      if (product.expiryTracking && !stockData.expiryDate) {
        throw createError("Expiry date is required for this product");
      }

      // 3. Create batch
      const [batch] = await Batch.create(
        [
          {
            productId: product._id,
            businessId,
            warehouseId,
            batchNumber: stockData.batchNumber?.trim() || `BATCH-${new mongoose.Types.ObjectId().toString().slice(-8).toUpperCase()}`,
            quantityReceived: stockData.quantity,
            remainingQty: stockData.quantity,
            unitCost: stockData.unitCost,
            expiryDate: parsedExpiryDate,
            receivedAt: new Date(),
          },
        ],
        { session },
      );

      // 5. Create stock movement
      const [movement] = await StockMovement.create(
        [
          {
            businessId,
            warehouseId,
            productId: product._id,
            performedBy,
            type: "stock_in",
            quantity: stockData.quantity,
            reason: reason.trim(),
            batchAllocations: [
              {
                batchId: batch._id,
                quantity: stockData.quantity,
              },
            ],
          },
        ],
        { session },
      );
      await appendAudit({ businessId, actorId: performedBy, action: "STOCK_RECEIVED", warehouseId, entityType: "Batch", entityId: batch._id, before: { quantity: 0 }, after: { quantity: stockData.quantity, batchNumber: batch.batchNumber }, reason: reason.trim(), session, ipAddress: stockData.ipAddress });

      createdBatch = batch;
      createdMovement = movement;
    });

    return {
      batch: createdBatch,
      movement: createdMovement,
    };
  } finally {
    await session.endSession();
  }
}

export default stockIn;
