import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import StockMovement from "../../src/models/StockMovement.js";

import stockAdjustment from "../../src/services/stockAdjustmentService.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Stock Adjustment Tests", () => {
  let businessA;
  let businessB;
  let userA;
  let userB;
  let productA;
  let productB;
  let batchA;
  let batchB;

  const PHONE_A = "9876745678";
  const PHONE_B = "9876756789";

  const EMAIL_A = "adjustment-a@example.com";
  const EMAIL_B = "adjustment-b@example.com";

  const SKU_A = "ADJUSTMENT_PRODUCT_A";
  const SKU_B = "ADJUSTMENT_PRODUCT_B";

  const BATCH_A = "ADJUSTMENT-BATCH-001";
  const BATCH_B = "ADJUSTMENT-BATCH-002";

  const TEST_REASON = "Stock Adjustment Test";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await User.init();
    await Product.init();
    await Batch.init();
    await StockMovement.init();

    await StockMovement.deleteMany({ reason: TEST_REASON });

    await Batch.deleteMany({
      batchNumber: { $in: [BATCH_A, BATCH_B] },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await User.deleteMany({
      email: { $in: [EMAIL_A, EMAIL_B] },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    // Create businesses
    businessA = await Business.create({
      name: "Adjustment Business A",
      email: "adjustment-business-a@example.com",
      phone: PHONE_A,
      address: "Rajkot, Gujarat",
    });

    businessB = await Business.create({
      name: "Adjustment Business B",
      email: "adjustment-business-b@example.com",
      phone: PHONE_B,
      address: "Ahmedabad, Gujarat",
    });

    // Create users
    userA = await User.create({
      name: "Adjustment User A",
      email: EMAIL_A,
      password: "test-password-only",
      businessId: businessA._id,
      role: "owner",
    });

    userB = await User.create({
      name: "Adjustment User B",
      email: EMAIL_B,
      password: "test-password-only",
      businessId: businessB._id,
      role: "owner",
    });

    // Create products
    productA = await Product.create({
      name: "Adjustment Product A",
      sku: SKU_A,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessA._id,
      unit: "kg",
    });

    productB = await Product.create({
      name: "Adjustment Product B",
      sku: SKU_B,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessB._id,
      unit: "kg",
    });

    // Create batches
    batchA = await Batch.create({
      productId: productA._id,
      businessId: businessA._id,
      batchNumber: BATCH_A,
      quantityReceived: 100,
      remainingQty: 100,
      unitCost: 30,
    });

    batchB = await Batch.create({
      productId: productB._id,
      businessId: businessB._id,
      batchNumber: BATCH_B,
      quantityReceived: 100,
      remainingQty: 100,
      unitCost: 40,
    });
  });

  after(async () => {
    await StockMovement.deleteMany({ reason: TEST_REASON });

    await Batch.deleteMany({
      batchNumber: { $in: [BATCH_A, BATCH_B] },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await User.deleteMany({
      email: { $in: [EMAIL_A, EMAIL_B] },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    await mongoose.disconnect();
  });

  it("should successfully increase stock", async () => {
    const movement = await stockAdjustment(
      {
        productId: productA._id,
        batchId: batchA._id,
        quantity: 10,
        direction: "increase",
        reason: TEST_REASON,
      },
      businessA._id,
      userA._id,
    );

    assert.ok(movement._id);
    assert.equal(movement.type, "adjustment");
    assert.equal(movement.adjustmentDirection, "increase");
    assert.equal(movement.quantity, 10);

    const updatedBatch = await Batch.findById(batchA._id);

    assert.equal(updatedBatch.remainingQty, 110);
    assert.equal(updatedBatch.quantityReceived, 110);
  });

  it("should successfully decrease stock", async () => {
    const movement = await stockAdjustment(
      {
        productId: productA._id,
        batchId: batchA._id,
        quantity: 20,
        direction: "decrease",
        reason: TEST_REASON,
      },
      businessA._id,
      userA._id,
    );

    assert.ok(movement._id);
    assert.equal(movement.adjustmentDirection, "decrease");

    const updatedBatch = await Batch.findById(batchA._id);

    assert.equal(updatedBatch.remainingQty, 90);
    assert.equal(updatedBatch.quantityReceived, 110);
  });

  it("should reject decrease when stock is insufficient", async () => {
    await assert.rejects(
      stockAdjustment(
        {
          productId: productA._id,
          batchId: batchA._id,
          quantity: 200,
          direction: "decrease",
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
      /Insufficient stock for decrease adjustment/,
    );

    const updatedBatch = await Batch.findById(batchA._id);

    assert.equal(updatedBatch.remainingQty, 90);
  });

  it("should reject a batch belonging to another business", async () => {
    await assert.rejects(
      stockAdjustment(
        {
          productId: productA._id,
          batchId: batchB._id,
          quantity: 10,
          direction: "increase",
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
      /Batch not found or does not belong to this business and product/,
    );

    const updatedBatch = await Batch.findById(batchB._id);

    assert.equal(updatedBatch.remainingQty, 100);
  });

  it("should reject a user belonging to another business", async () => {
    await assert.rejects(
      stockAdjustment(
        {
          productId: productA._id,
          batchId: batchA._id,
          quantity: 10,
          direction: "increase",
          reason: TEST_REASON,
        },
        businessA._id,
        userB._id,
      ),
      /User not found or does not belong to this business/,
    );

    const updatedBatch = await Batch.findById(batchA._id);

    assert.equal(updatedBatch.remainingQty, 90);
  });

  it("should reject zero adjustment quantity", async () => {
    await assert.rejects(
      stockAdjustment(
        {
          productId: productA._id,
          batchId: batchA._id,
          quantity: 0,
          direction: "increase",
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
      /Adjustment quantity must be greater than zero/,
    );

    const updatedBatch = await Batch.findById(batchA._id);

    assert.equal(updatedBatch.remainingQty, 90);
  });

  it("should reject an invalid adjustment direction", async () => {
    await assert.rejects(
      stockAdjustment(
        {
          productId: productA._id,
          batchId: batchA._id,
          quantity: 10,
          direction: "invalid",
          reason: TEST_REASON,
        },
        businessA._id,
        userA._id,
      ),
      /Invalid adjustment direction/,
    );

    const updatedBatch = await Batch.findById(batchA._id);

    assert.equal(updatedBatch.remainingQty, 90);
  });

  it("should roll back stock changes if movement creation fails", async () => {
    await assert.rejects(
      stockAdjustment(
        {
          productId: productA._id,
          batchId: batchA._id,
          quantity: 10,
          direction: "increase",
          reason: "",
        },
        businessA._id,
        userA._id,
      ),
    );

    const updatedBatch = await Batch.findById(batchA._id);

    assert.equal(updatedBatch.remainingQty, 90);
    assert.equal(updatedBatch.quantityReceived, 110);

    const movement = await StockMovement.findOne({
      productId: productA._id,
      reason: "",
    });

    assert.equal(movement, null);
  });
});
