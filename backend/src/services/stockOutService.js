import mongoose from "mongoose";

import Business from "../models/Business.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";
import allocateStockFEFO from "./fefoService.js";
import { resolveWarehouse } from "./warehouseAccess.js";
import { appendAudit } from "./auditWriter.js";

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function stockOut(stockData, businessId, performedBy) {
  if (!stockData || typeof stockData !== "object" || Array.isArray(stockData)) {
    throw createError("Stock-out data is required");
  }

  const { productId, quantity, reason } = stockData;

  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Valid product ID is required");
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createError("Stock-out quantity must be greater than zero");
  }
  if (typeof reason !== "string" || !reason.trim()) {
    throw createError("Stock-out reason is required");
  }

  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      // 1. Validate business
      const business = await Business.findById(businessId).session(session);

      if (!business) {
        throw createError("Business not found", 404);
      }

      // 2. Validate product ownership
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

      // 3. Validate user ownership
      const user = await User.findOne({
        _id: performedBy,
        businessId,
      }).session(session);

      if (!user) {
        throw createError("User not found or does not belong to this business", 404);
      }
      const warehouseId = await resolveWarehouse(businessId, stockData.warehouseId, stockData.user, session);

      // 4. Allocate quantity using FEFO (single source of truth for allocation logic)
      const allocations = await allocateStockFEFO(
        { productId, quantity, warehouseId },
        businessId,
        session,
      );

      // 5. Deduct stock from allocated batches
      for (const allocation of allocations) {
        const updatedBatch = await Batch.findOneAndUpdate(
          {
            _id: allocation.batchId,
            businessId,
            warehouseId,
            productId,
            remainingQty: { $gte: allocation.quantity },
          },
          {
            $inc: {
              remainingQty: -allocation.quantity,
            },
          },
          {
            returnDocument: "after",
            runValidators: true,
            session,
          },
        );

        if (!updatedBatch) {
          throw createError("Stock changed during issue; retry the request", 409);
        }
        await appendAudit({ businessId, actorId: performedBy, action: "STOCK_ISSUED", warehouseId, entityType: "Batch", entityId: updatedBatch._id, before: { quantity: updatedBatch.remainingQty + allocation.quantity }, after: { quantity: updatedBatch.remainingQty }, reason: reason.trim(), session, ipAddress: stockData.ipAddress });
      }

      // 6. Create stock movement
      const movement = await StockMovement.create(
        [
          {
            businessId,
            warehouseId,
            productId,
            performedBy,
            type: "stock_out",
            quantity,
            reason: reason.trim(),
            batchAllocations: allocations,
          },
        ],
        { session },
      );

      result = {
        movement: movement[0],
        allocations,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
}

export default stockOut;
