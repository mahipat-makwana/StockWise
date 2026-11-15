import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";

import testDatabaseConnection from "../../src/config/testDb.js";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import Product from "../../src/models/Product.js";
import Category from "../../src/models/Category.js";
import Supplier from "../../src/models/Supplier.js";
import Batch from "../../src/models/Batch.js";
import StockMovement from "../../src/models/StockMovement.js";

import {
  getStockSummary,
  getProductStockReport,
  getBatchInventoryReport,
  getExpiryReport,
  getStockMovementReport,
} from "../../src/services/reportService.js";

dotenv.config();

describe("Inventory Report Service Tests", () => {
  let business;
  let user;
  let product;
  let category;
  let supplier;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;

  const makeDate = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(12, 0, 0, 0);
    return date;
  };

  const createBatch = async ({ batchNumber, quantity, expiryDate }) => {
    return Batch.create({
      productId: product._id,
      businessId: business._id,
      supplierId: supplier._id,
      batchNumber: `${batchNumber}_${suffix}`,
      quantityReceived: quantity,
      remainingQty: quantity,
      unitCost: 10,
      expiryDate,
    });
  };

  before(async () => {
    await testDatabaseConnection();

    await Promise.all([
      Business.init(),
      User.init(),
      Product.init(),
      Category.init(),
      Supplier.init(),
      Batch.init(),
      StockMovement.init(),
    ]);

    business = await Business.create({
      name: `Report Business ${suffix}`,
      email: `report_${suffix}@example.com`,
      phone: "7" + String(Date.now()).slice(-9),
      address: "Test Address",
    });

    user = await User.create({
      name: "Report Test User",
      email: `report_user_${suffix}@example.com`,
      password: "testpassword123",
      businessId: business._id,
      role: "owner",
    });

    category = await Category.create({
      name: `report_category_${suffix}`,
      businessId: business._id,
    });

    supplier = await Supplier.create({
      name: "Report Supplier",
      phone: "8" + String(Date.now()).slice(-9),
      businessId: business._id,
    });

    product = await Product.create({
      name: "Report Product",
      sku: `REPORT_${suffix}`,
      categoryId: category._id,
      businessId: business._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });
  });

  beforeEach(async () => {
    await StockMovement.deleteMany({
      businessId: business._id,
    });

    await Batch.deleteMany({
      businessId: business._id,
    });
  });

  after(async () => {
    if (business?._id) {
      await StockMovement.deleteMany({ businessId: business._id });
      await Batch.deleteMany({ businessId: business._id });
      await Product.deleteMany({ businessId: business._id });
      await Category.deleteMany({ businessId: business._id });
      await Supplier.deleteMany({ businessId: business._id });
      await User.deleteOne({ _id: user?._id });
      await Business.deleteOne({ _id: business._id });
    }

    await mongoose.disconnect();
  });

  it("should generate a stock summary report", async () => {
    await createBatch({
      batchNumber: "SUMMARY_VALID",
      quantity: 20,
      expiryDate: makeDate(20),
    });

    await createBatch({
      batchNumber: "SUMMARY_EXPIRED",
      quantity: 10,
      expiryDate: makeDate(-5),
    });

    const result = await getStockSummary(business._id);

    assert.equal(result.totalProducts, 1);
    assert.equal(result.totalAvailableStock, 20);
    assert.equal(result.expiredStock, 10);
    assert.equal(result.nearExpiryStock, 20);
  });

  it("should generate a product-wise stock report", async () => {
    await createBatch({
      batchNumber: "PRODUCT_REPORT",
      quantity: 3,
      expiryDate: makeDate(40),
    });

    const result = await getProductStockReport(business._id);

    assert.equal(result.length, 1);
    assert.equal(result[0].availableQty, 3);
    assert.equal(result[0].lowStock, true);
    assert.equal(result[0].reorderLevel, 5);
  });

  it("should generate a batch-wise inventory report", async () => {
    const batch = await createBatch({
      batchNumber: "BATCH_REPORT",
      quantity: 25,
      expiryDate: makeDate(40),
    });

    const result = await getBatchInventoryReport(business._id);

    assert.equal(result.length, 1);
    assert.equal(result[0].remainingQty, 25);
    assert.equal(result[0].productId.name, product.name);
    assert.equal(result[0]._id.toString(), batch._id.toString());
  });

  it("should generate an expiry report", async () => {
    await createBatch({
      batchNumber: "EXPIRY_REPORT",
      quantity: 10,
      expiryDate: makeDate(-5),
    });

    await createBatch({
      batchNumber: "NEAR_REPORT",
      quantity: 20,
      expiryDate: makeDate(10),
    });

    const result = await getExpiryReport(business._id);

    assert.equal(result.expiredBatches.length, 1);
    assert.equal(result.nearExpiryBatches.length, 1);
  });

  it("should generate a stock movement history report", async () => {
    await StockMovement.create({
      businessId: business._id,
      productId: product._id,
      performedBy: user._id,
      type: "stock_in",
      quantity: 10,
      reason: "Report test",
      batchAllocations: [
        {
          batchId: new mongoose.Types.ObjectId(),
          quantity: 10,
        },
      ],
    });

    const result = await getStockMovementReport(business._id);

    assert.equal(result.length, 1);
    assert.equal(result[0].type, "stock_in");
    assert.equal(result[0].productId.name, product.name);
  });

  it("should filter movements by type", async () => {
    await StockMovement.create([
      {
        businessId: business._id,
        productId: product._id,
        performedBy: user._id,
        type: "stock_in",
        quantity: 10,
        reason: "Stock received",
        batchAllocations: [
          {
            batchId: new mongoose.Types.ObjectId(),
            quantity: 10,
          },
        ],
      },
      {
        businessId: business._id,
        productId: product._id,
        performedBy: user._id,
        type: "stock_out",
        quantity: 5,
        reason: "Customer sale",
        batchAllocations: [
          {
            batchId: new mongoose.Types.ObjectId(),
            quantity: 5,
          },
        ],
      },
    ]);

    const result = await getStockMovementReport(business._id, {
      type: "stock_out",
    });

    assert.equal(result.length, 1);
    assert.equal(result[0].type, "stock_out");
  });

  it("should filter movements by date range", async () => {
    const movement = await StockMovement.create({
      businessId: business._id,
      productId: product._id,
      performedBy: user._id,
      type: "stock_in",
      quantity: 10,
      reason: "Date range test",
      batchAllocations: [
        {
          batchId: new mongoose.Types.ObjectId(),
          quantity: 10,
        },
      ],
    });

    const date = movement.created_at.toISOString().slice(0, 10);

    const result = await getStockMovementReport(business._id, {
      startDate: date,
      endDate: date,
    });

    assert.equal(result.length, 1);
    assert.equal(result[0]._id.toString(), movement._id.toString());
  });

  it("should reject an invalid movement type", async () => {
    await assert.rejects(
      getStockMovementReport(business._id, {
        type: "invalid",
      }),
      { message: "Invalid stock movement type" },
    );
  });

  it("should reject an invalid date range", async () => {
    await assert.rejects(
      getStockMovementReport(business._id, {
        startDate: "invalid-date",
      }),
      { message: "Invalid start date" },
    );

    await assert.rejects(
      getStockMovementReport(business._id, {
        startDate: "2026-12-10",
        endDate: "2026-12-01",
      }),
      { message: "Start date cannot be after end date" },
    );
  });

  it("should reject an invalid near-expiry period", async () => {
    await assert.rejects(getStockSummary(business._id, -5), {
      message: "Near-expiry days must be a non-negative integer",
    });

    await assert.rejects(getExpiryReport(business._id, -5), {
      message: "Near-expiry days must be a non-negative integer",
    });
  });
});
