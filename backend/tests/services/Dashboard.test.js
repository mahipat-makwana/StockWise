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

import getDashboardStats from "../../src/services/dashboardService.js";

dotenv.config();

describe("Dashboard Service Tests", () => {
  let business;
  let anotherBusiness;
  let user;
  let category;
  let supplier;
  let product;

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
      name: `Dashboard Business ${suffix}`,
      email: `dashboard_${suffix}@example.com`,
      phone: "7" + String(Date.now()).slice(-9),
      address: "Test Address",
    });

    anotherBusiness = await Business.create({
      name: `Another Dashboard Business ${suffix}`,
      email: `another_dashboard_${suffix}@example.com`,
      phone: "8" + String(Date.now()).slice(-9),
      address: "Another Address",
    });

    user = await User.create({
      name: "Dashboard Test User",
      email: `dashboard_user_${suffix}@example.com`,
      password: "testpassword123",
      businessId: business._id,
      role: "owner",
    });

    category = await Category.create({
      name: `dashboard_category_${suffix}`,
      businessId: business._id,
    });

    supplier = await Supplier.create({
      name: "Dashboard Supplier",
      phone: "9" + String(Date.now()).slice(-9),
      businessId: business._id,
    });

    product = await Product.create({
      name: "Dashboard Product",
      sku: `DASHBOARD_${suffix}`,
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

    if (anotherBusiness?._id) {
      await Business.deleteOne({ _id: anotherBusiness._id });
    }

    await mongoose.disconnect();
  });

  it("should return total products, categories and suppliers", async () => {
    const result = await getDashboardStats(business._id);

    assert.equal(result.summary.totalProducts, 1);
    assert.equal(result.summary.totalCategories, 1);
    assert.equal(result.summary.totalSuppliers, 1);
  });

  it("should calculate total available stock excluding expired batches", async () => {
    await createBatch({
      batchNumber: "VALID",
      quantity: 20,
      expiryDate: makeDate(20),
    });

    await createBatch({
      batchNumber: "EXPIRED",
      quantity: 100,
      expiryDate: makeDate(-5),
    });

    const result = await getDashboardStats(business._id);

    assert.equal(result.summary.totalAvailableStock, 20);
    assert.equal(result.summary.expiredBatches, 1);
  });

  it("should identify low-stock products", async () => {
    await createBatch({
      batchNumber: "LOW",
      quantity: 3,
      expiryDate: makeDate(20),
    });

    const result = await getDashboardStats(business._id);

    assert.equal(result.summary.lowStockProducts, 1);
    assert.equal(result.lowStockProducts[0].availableQty, 3);
    assert.equal(result.lowStockProducts[0].reorderLevel, 5);
  });

  it("should identify near-expiry batches", async () => {
    await createBatch({
      batchNumber: "NEAR",
      quantity: 20,
      expiryDate: makeDate(10),
    });

    const result = await getDashboardStats(business._id);

    assert.equal(result.summary.nearExpiryBatches, 1);
  });

  it("should identify expired batches", async () => {
    await createBatch({
      batchNumber: "EXPIRED_ONLY",
      quantity: 20,
      expiryDate: makeDate(-5),
    });

    const result = await getDashboardStats(business._id);

    assert.equal(result.summary.expiredBatches, 1);
    assert.equal(result.summary.totalAvailableStock, 0);
  });

  it("should return recent stock movements", async () => {
    await StockMovement.create({
      businessId: business._id,
      productId: product._id,
      performedBy: user._id,
      type: "stock_in",
      quantity: 10,
      reason: "Dashboard test stock in",
      batchAllocations: [
        {
          batchId: new mongoose.Types.ObjectId(),
          quantity: 10,
        },
      ],
    });

    const result = await getDashboardStats(business._id);

    assert.equal(result.recentMovements.length, 1);
    assert.equal(result.recentMovements[0].type, "stock_in");
  });

  it("should return empty inventory statistics when no batches exist", async () => {
    const result = await getDashboardStats(business._id);

    assert.equal(result.summary.totalAvailableStock, 0);
    assert.equal(result.summary.nearExpiryBatches, 0);
    assert.equal(result.summary.expiredBatches, 0);
    assert.equal(result.summary.lowStockProducts, 1);
  });

  it("should reject an invalid near-expiry period", async () => {
    await assert.rejects(getDashboardStats(business._id, -5), {
      message: "Near-expiry days must be a non-negative integer",
    });
  });
});
