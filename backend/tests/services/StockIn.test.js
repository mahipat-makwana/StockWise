import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import Product from "../../src/models/Product.js";
import Supplier from "../../src/models/Supplier.js";
import Batch from "../../src/models/Batch.js";
import StockMovement from "../../src/models/StockMovement.js";

import stockIn from "../../src/services/stockInService.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Stock In Tests", () => {
  let businessA;
  let businessB;
  let userA;
  let productA;
  let productB;
  let expiryProduct;
  let supplierA;
  let supplierB;

  const PHONE_A = "9876689012";
  const PHONE_B = "9876690123";

  const USER_EMAIL = "stockin-owner@example.com";

  const SUPPLIER_PHONE_A = "9876701234";
  const SUPPLIER_PHONE_B = "9876712345";

  const SKU_A = "STOCKIN_PRODUCT_A";
  const SKU_B = "STOCKIN_PRODUCT_B";
  const SKU_EXPIRY = "STOCKIN_EXPIRY";

  const TEST_BATCHES = [
    "STOCKIN-BATCH-001",
    "STOCKIN-BATCH-002",
    "STOCKIN-BATCH-003",
    "STOCKIN-BATCH-004",
    "STOCKIN-BATCH-005",
    "STOCKIN-BATCH-006",
  ];

  const TEST_REASON = "Stock In Test";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await User.init();
    await Product.init();
    await Supplier.init();
    await Batch.init();
    await StockMovement.init();

    await StockMovement.deleteMany({ reason: TEST_REASON });

    await Batch.deleteMany({
      batchNumber: { $in: TEST_BATCHES },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B, SKU_EXPIRY] },
    });

    await Supplier.deleteMany({
      phone: {
        $in: [SUPPLIER_PHONE_A, SUPPLIER_PHONE_B],
      },
    });

    await User.deleteMany({ email: USER_EMAIL });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    // Create businesses
    businessA = await Business.create({
      name: "Stock In Business A",
      email: "stockin-business-a@example.com",
      phone: PHONE_A,
      address: "Rajkot, Gujarat",
    });

    businessB = await Business.create({
      name: "Stock In Business B",
      email: "stockin-business-b@example.com",
      phone: PHONE_B,
      address: "Ahmedabad, Gujarat",
    });

    // Create owner
    userA = await User.create({
      name: "Stock In Owner",
      email: USER_EMAIL,
      password: "test-password-only",
      businessId: businessA._id,
      role: "owner",
    });

    // Create products
    productA = await Product.create({
      name: "Stock In Rice",
      sku: SKU_A,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessA._id,
      unit: "kg",
    });

    productB = await Product.create({
      name: "Other Business Rice",
      sku: SKU_B,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessB._id,
      unit: "kg",
    });

    expiryProduct = await Product.create({
      name: "Expiry Tracking Product",
      sku: SKU_EXPIRY,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessA._id,
      unit: "kg",
      expiryTracking: true,
    });

    // Create suppliers
    supplierA = await Supplier.create({
      name: "Stock In Supplier A",
      phone: SUPPLIER_PHONE_A,
      businessId: businessA._id,
    });

    supplierB = await Supplier.create({
      name: "Stock In Supplier B",
      phone: SUPPLIER_PHONE_B,
      businessId: businessB._id,
    });
  });

  after(async () => {
    await StockMovement.deleteMany({ reason: TEST_REASON });

    await Batch.deleteMany({
      batchNumber: { $in: TEST_BATCHES },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B, SKU_EXPIRY] },
    });

    await Supplier.deleteMany({
      phone: {
        $in: [SUPPLIER_PHONE_A, SUPPLIER_PHONE_B],
      },
    });

    await User.deleteMany({ email: USER_EMAIL });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    await mongoose.disconnect();
  });

  it("should successfully add stock and create a movement", async () => {
    const result = await stockIn(
      {
        productId: productA._id,
        supplierId: supplierA._id,
        batchNumber: TEST_BATCHES[0],
        quantity: 100,
        unitCost: 50,
        reason: TEST_REASON,
      },
      businessA._id,
      userA._id,
    );

    assert.ok(result.batch._id);
    assert.ok(result.movement._id);

    assert.equal(result.batch.remainingQty, 100);
    assert.equal(result.batch.quantityReceived, 100);
    assert.equal(result.movement.type, "stock_in");
    assert.equal(result.movement.quantity, 100);
  });

  it("should reject a product belonging to another business", async () => {
    await assert.rejects(
      stockIn(
        {
          productId: productB._id,
          batchNumber: TEST_BATCHES[1],
          quantity: 50,
          unitCost: 40,
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
      /Product not found or does not belong to this business/,
    );

    assert.equal(await Batch.findOne({ batchNumber: TEST_BATCHES[1] }), null);
  });

  it("should reject a supplier belonging to another business", async () => {
    await assert.rejects(
      stockIn(
        {
          productId: productA._id,
          supplierId: supplierB._id,
          batchNumber: TEST_BATCHES[2],
          quantity: 50,
          unitCost: 40,
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
      /Supplier not found or does not belong to this business/,
    );

    assert.equal(await Batch.findOne({ batchNumber: TEST_BATCHES[2] }), null);
  });

  it("should reject stock without expiry date for expiry-tracked product", async () => {
    await assert.rejects(
      stockIn(
        {
          productId: expiryProduct._id,
          batchNumber: TEST_BATCHES[3],
          quantity: 50,
          unitCost: 40,
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
      /Expiry date is required for this product/,
    );

    assert.equal(await Batch.findOne({ batchNumber: TEST_BATCHES[3] }), null);
  });

  it("should accept stock with expiry date for expiry-tracked product", async () => {
    const expiryDate = new Date("2027-12-31");

    const result = await stockIn(
      {
        productId: expiryProduct._id,
        batchNumber: TEST_BATCHES[4],
        quantity: 50,
        unitCost: 40,
        expiryDate,
        reason: TEST_REASON,
      },
      businessA._id,
      userA._id,
    );

    assert.ok(result.batch._id);

    assert.equal(
      result.batch.expiryDate.toISOString(),
      expiryDate.toISOString(),
    );
  });

  it("should reject zero quantity", async () => {
    await assert.rejects(
      stockIn(
        {
          productId: productA._id,
          batchNumber: TEST_BATCHES[5],
          quantity: 0,
          unitCost: 40,
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
    );

    assert.equal(await Batch.findOne({ batchNumber: TEST_BATCHES[5] }), null);
  });
});
