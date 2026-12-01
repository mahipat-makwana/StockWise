import mongoose from "mongoose";

import Business from "../models/Business.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";
import { resolveWarehouse } from "./warehouseAccess.js";
import { appendAudit } from "./auditWriter.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function stockAdjustment(adjustmentData, businessId, performedBy) {
  if (
    !adjustmentData ||
    typeof adjustmentData !== "object" ||
    Array.isArray(adjustmentData)
  ) {
    throw createError("Adjustment data is required");
  }

  const { productId, batchId, quantity, direction, reason } = adjustmentData;

  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Valid product ID is required");
  }
  if (!mongoose.isValidObjectId(batchId)) {
    throw createError("Valid batch ID is required");
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createError("Adjustment quantity must be greater than zero");
  }
  if (!["increase", "decrease"].includes(direction)) {
    throw createError("Invalid adjustment direction");
  }
  if (typeof reason !== "string" || !reason.trim()) {
    throw createError("Adjustment reason is required");
  }

  const session = await mongoose.startSession();

  try {
    let createdMovement;

    await session.withTransaction(async () => {
      // 3. Validate business
      const business = await Business.findById(businessId).session(session);

      if (!business) {
        throw createError("Business not found", 404);
      }

      // 4. Validate product ownership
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

      // 5. Validate user ownership
      const user = await User.findOne({
        _id: performedBy,
        businessId,
      }).session(session);

      if (!user) {
        throw createError("User not found or does not belong to this business", 404);
      }

      // 6. Validate batch ownership and product relationship
      const batch = await Batch.findOne({
        _id: batchId,
        productId,
        businessId,
      }).session(session);
      const warehouseId = await resolveWarehouse(businessId, adjustmentData.warehouseId, adjustmentData.user, session);

      if (!batch) {
        throw createError(
          "Batch not found or does not belong to this business and product",
          404,
        );
      }
      if (String(batch.warehouseId) !== String(warehouseId)) throw createError("Batch does not belong to the selected warehouse", 403);

      // 7. Update batch quantity
      let updateResult;

      if (direction === "increase") {
        updateResult = await Batch.updateOne(
          {
            _id: batchId,
            productId,
            businessId,
            warehouseId,
          },
          {
            $inc: {
              remainingQty: quantity,
              quantityReceived: quantity,
            },
          },
          { session },
        );
      } else {
        updateResult = await Batch.updateOne(
          {
            _id: batchId,
            productId,
            businessId,
            warehouseId,
            remainingQty: { $gte: quantity },
          },
          {
            $inc: {
              remainingQty: -quantity,
            },
          },
          { session },
        );

        if (updateResult.modifiedCount !== 1) {
          throw createError("Insufficient stock for decrease adjustment", 409);
        }
      }

      if (updateResult.modifiedCount !== 1) {
        throw createError("Stock adjustment could not be completed", 409);
      }

      // 8. Record adjustment movement
      const [movement] = await StockMovement.create(
        [
          {
            businessId,
            warehouseId,
            productId,
            performedBy,
            type: "adjustment",
            adjustmentDirection: direction,
            quantity,
            reason: reason.trim(),
            batchAllocations: [
              {
                batchId,
                quantity,
              },
            ],
          },
        ],
        { session },
      );

      createdMovement = movement;
      const afterQuantity = direction === "increase" ? batch.remainingQty + quantity : batch.remainingQty - quantity;
      await appendAudit({ businessId, actorId: performedBy, action: "STOCK_ADJUSTED", warehouseId, entityType: "Batch", entityId: batch._id, before: { quantity: batch.remainingQty }, after: { quantity: afterQuantity }, reason: reason.trim(), session, ipAddress: adjustmentData.ipAddress });
    });

    return createdMovement;
  } finally {
    await session.endSession();
  }
}

export default stockAdjustment;
