import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";

import testDatabaseConnection from "../../src/config/testDb.js";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import StockMovement from "../../src/models/StockMovement.js";

import stockOut from "../../src/services/stockOutService.js";

dotenv.config();

describe("Stock Out Service with FEFO", () => {
  let business;
  let anotherBusiness;
  let user;
  let anotherUser;
  let product;
  let anotherProduct;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;

  const makeFutureDate = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(12, 0, 0, 0);
    return date;
  };

  const createBatch = async ({
    batchNumber,
    quantity,
    expiryDate,
    receivedDaysAgo = 0,
    targetProduct = product,
    targetBusiness = business,
  }) => {
    const receivedAt = new Date();
    receivedAt.setDate(receivedAt.getDate() - receivedDaysAgo);

    return Batch.create({
      productId: targetProduct._id,
      businessId: targetBusiness._id,
      batchNumber: `${batchNumber}_${suffix}`,
      quantityReceived: quantity,
      remainingQty: quantity,
      unitCost: 10,
      expiryDate,
      receivedAt,
    });
  };

  const createStockOut = (quantity, reason = "Customer sale") => {
    return stockOut(
      {
        productId: product._id,
        quantity,
        reason,
      },
      business._id,
      user._id,
    );
  };

  before(async () => {
    await testDatabaseConnection();

    await Promise.all([
      Business.init(),
      User.init(),
      Product.init(),
      Batch.init(),
      StockMovement.init(),
    ]);

    business = await Business.create({
      name: `Stock Out Business ${suffix}`,
      email: `stockout_${suffix}@example.com`,
      phone: "7" + String(Date.now()).slice(-9),
      address: "Test Address",
    });

    anotherBusiness = await Business.create({
      name: `Another Stock Out Business ${suffix}`,
      email: `another_stockout_${suffix}@example.com`,
      phone: "8" + String(Date.now()).slice(-9),
      address: "Another Test Address",
    });

    user = await User.create({
      name: "Stock Out Test User",
      email: `stockout_user_${suffix}@example.com`,
      password: "testpassword123",
      businessId: business._id,
      role: "owner",
    });

    anotherUser = await User.create({
      name: "Another Stock Out User",
      email: `another_stockout_user_${suffix}@example.com`,
      password: "testpassword123",
      businessId: anotherBusiness._id,
      role: "owner",
    });

    product = await Product.create({
      name: "Stock Out Product",
      sku: `STOCKOUT_${suffix}`,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: business._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });

    anotherProduct = await Product.create({
      name: "Another Stock Out Product",
      sku: `ANOTHER_STOCKOUT_${suffix}`,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: anotherBusiness._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });
  });

  beforeEach(async () => {
    await StockMovement.deleteMany({
      businessId: business?._id,
    });

    await Batch.deleteMany({
      businessId: business?._id,
    });
  });

  after(async () => {
    if (business?._id) {
      await StockMovement.deleteMany({ businessId: business._id });
      await Batch.deleteMany({ businessId: business._id });
      await Product.deleteMany({ businessId: business._id });
      await User.deleteOne({ _id: user?._id });
      await Business.deleteOne({ _id: business._id });
    }

    if (anotherBusiness?._id) {
      await Product.deleteMany({
        businessId: anotherBusiness._id,
      });
      await User.deleteOne({ _id: anotherUser?._id });
      await Business.deleteOne({ _id: anotherBusiness._id });
    }

    await mongoose.disconnect();
  });

  it("should deduct stock from the earliest-expiring batch first", async () => {
    const laterBatch = await createBatch({
      batchNumber: "LATER",
      quantity: 30,
      expiryDate: makeFutureDate(30),
    });

    const earlierBatch = await createBatch({
      batchNumber: "EARLIER",
      quantity: 20,
      expiryDate: makeFutureDate(10),
    });

    const result = await createStockOut(10);

    const updatedEarlier = await Batch.findById(earlierBatch._id);
    const updatedLater = await Batch.findById(laterBatch._id);

    assert.equal(updatedEarlier.remainingQty, 10);
    assert.equal(updatedLater.remainingQty, 30);

    assert.equal(result.allocations.length, 1);
    assert.equal(
      result.allocations[0].batchId.toString(),
      earlierBatch._id.toString(),
    );
    assert.equal(result.allocations[0].quantity, 10);

    assert.equal(result.movement.type, "stock_out");
    assert.equal(result.movement.quantity, 10);
  });

  it("should deduct stock across multiple batches using FEFO", async () => {
    const firstBatch = await createBatch({
      batchNumber: "MULTI_FIRST",
      quantity: 20,
      expiryDate: makeFutureDate(5),
    });

    const secondBatch = await createBatch({
      batchNumber: "MULTI_SECOND",
      quantity: 30,
      expiryDate: makeFutureDate(15),
    });

    const result = await createStockOut(35);

    const updatedFirst = await Batch.findById(firstBatch._id);
    const updatedSecond = await Batch.findById(secondBatch._id);

    assert.equal(updatedFirst.remainingQty, 0);
    assert.equal(updatedSecond.remainingQty, 15);

    assert.equal(result.allocations.length, 2);
    assert.equal(result.allocations[0].quantity, 20);
    assert.equal(result.allocations[1].quantity, 15);

    assert.equal(result.movement.batchAllocations.length, 2);
  });

  it("should exclude expired batches from stock-out allocation", async () => {
    const expiredBatch = await createBatch({
      batchNumber: "EXPIRED",
      quantity: 100,
      expiryDate: makeFutureDate(-5),
    });

    const validBatch = await createBatch({
      batchNumber: "VALID",
      quantity: 20,
      expiryDate: makeFutureDate(10),
    });

    await createStockOut(10);

    const updatedExpired = await Batch.findById(expiredBatch._id);
    const updatedValid = await Batch.findById(validBatch._id);

    assert.equal(updatedExpired.remainingQty, 100);
    assert.equal(updatedValid.remainingQty, 10);
  });

  it("should reject stock-out when eligible stock is insufficient", async () => {
    const expiredBatch = await createBatch({
      batchNumber: "INSUFFICIENT_EXPIRED",
      quantity: 100,
      expiryDate: makeFutureDate(-5),
    });

    const validBatch = await createBatch({
      batchNumber: "INSUFFICIENT_VALID",
      quantity: 10,
      expiryDate: makeFutureDate(10),
    });

    await assert.rejects(createStockOut(20), {
      message: "Insufficient non-expired stock",
    });

    const unchangedExpired = await Batch.findById(expiredBatch._id);
    const unchangedValid = await Batch.findById(validBatch._id);

    assert.equal(unchangedExpired.remainingQty, 100);
    assert.equal(unchangedValid.remainingQty, 10);

    assert.equal(
      await StockMovement.countDocuments({
        businessId: business._id,
      }),
      0,
    );
  });

  it("should reject a product belonging to another business", async () => {
    await assert.rejects(
      stockOut(
        {
          productId: anotherProduct._id,
          quantity: 5,
          reason: "Customer sale",
        },
        business._id,
        user._id,
      ),
      {
        message: "Product not found or does not belong to this business",
      },
    );
  });

  it("should reject a user belonging to another business", async () => {
    await assert.rejects(
      stockOut(
        {
          productId: product._id,
          quantity: 5,
          reason: "Customer sale",
        },
        business._id,
        anotherUser._id,
      ),
      {
        message: "User not found or does not belong to this business",
      },
    );
  });

  it("should reject zero or negative stock-out quantity", async () => {
    await assert.rejects(createStockOut(0), {
      message: "Stock-out quantity must be greater than zero",
    });

    await assert.rejects(createStockOut(-5), {
      message: "Stock-out quantity must be greater than zero",
    });
  });

  it("should rollback batch deductions if movement creation fails", async () => {
    const batch = await createBatch({
      batchNumber: "ROLLBACK",
      quantity: 20,
      expiryDate: makeFutureDate(10),
    });

    await assert.rejects(createStockOut(5, ""));

    const unchangedBatch = await Batch.findById(batch._id);

    assert.equal(unchangedBatch.remainingQty, 20);

    assert.equal(
      await StockMovement.countDocuments({
        businessId: business._id,
      }),
      0,
    );
  });
});
