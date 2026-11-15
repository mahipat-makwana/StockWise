import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import StockMovement from "../../src/models/StockMovement.js";

import createStockMovement from "../../src/services/stockMovementService.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("StockMovement Tenant Validation Tests", () => {
  let businessA;
  let businessB;

  let userA;
  let userB;

  let productA;
  let productB;

  let batchA;
  let batchB;

  const PHONE_A = "9876667890";
  const PHONE_B = "9876678901";

  const USER_EMAIL_A = "movement-tenant-a@example.com";
  const USER_EMAIL_B = "movement-tenant-b@example.com";

  const SKU_A = "MOV_TENANT_A";
  const SKU_B = "MOV_TENANT_B";

  const BATCH_A = "MOV-TENANT-BATCH-A";
  const BATCH_B = "MOV-TENANT-BATCH-B";

  const REASON = "Tenant validation test movement";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await User.init();
    await Product.init();
    await Batch.init();
    await StockMovement.init();

    await StockMovement.deleteMany({ reason: REASON });

    await Batch.deleteMany({
      batchNumber: { $in: [BATCH_A, BATCH_B] },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await User.deleteMany({
      email: { $in: [USER_EMAIL_A, USER_EMAIL_B] },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    // Create two businesses
    businessA = await Business.create({
      name: "Movement Business A",
      email: "movement-business-a@example.com",
      phone: PHONE_A,
      address: "Rajkot, Gujarat",
    });

    businessB = await Business.create({
      name: "Movement Business B",
      email: "movement-business-b@example.com",
      phone: PHONE_B,
      address: "Ahmedabad, Gujarat",
    });

    // Create users
    userA = await User.create({
      name: "Movement User A",
      email: USER_EMAIL_A,
      password: "test-password-only",
      businessId: businessA._id,
      role: "owner",
    });

    userB = await User.create({
      name: "Movement User B",
      email: USER_EMAIL_B,
      password: "test-password-only",
      businessId: businessB._id,
      role: "owner",
    });

    // Create products
    productA = await Product.create({
      name: "Movement Product A",
      sku: SKU_A,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessA._id,
      unit: "kg",
    });

    productB = await Product.create({
      name: "Movement Product B",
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
    await StockMovement.deleteMany({ reason: REASON });

    await Batch.deleteMany({
      batchNumber: { $in: [BATCH_A, BATCH_B] },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await User.deleteMany({
      email: { $in: [USER_EMAIL_A, USER_EMAIL_B] },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    await mongoose.disconnect();
  });

  it("should create movement with valid business references", async () => {
    const movement = await createStockMovement(
      {
        productId: productA._id,
        performedBy: userA._id,
        type: "stock_out",
        quantity: 10,
        reason: REASON,
        batchAllocations: [
          {
            batchId: batchA._id,
            quantity: 10,
          },
        ],
      },
      businessA._id,
    );

    assert.ok(movement._id);

    assert.equal(movement.businessId.toString(), businessA._id.toString());

    assert.equal(movement.productId.toString(), productA._id.toString());

    assert.equal(movement.performedBy.toString(), userA._id.toString());
  });

  it("should reject a product belonging to another business", async () => {
    await assert.rejects(
      createStockMovement(
        {
          productId: productB._id,
          performedBy: userA._id,
          type: "stock_out",
          quantity: 10,
          reason: REASON,
        },
        businessA._id,
      ),
      {
        message: "Product not found or does not belong to this business",
      },
    );
  });

  it("should reject a user belonging to another business", async () => {
    await assert.rejects(
      createStockMovement(
        {
          productId: productA._id,
          performedBy: userB._id,
          type: "stock_out",
          quantity: 10,
          reason: REASON,
        },
        businessA._id,
      ),
      {
        message: "User not found or does not belong to this business",
      },
    );
  });

  it("should reject a batch belonging to another business", async () => {
    await assert.rejects(
      createStockMovement(
        {
          productId: productA._id,
          performedBy: userA._id,
          type: "stock_out",
          quantity: 10,
          reason: REASON,
          batchAllocations: [
            {
              batchId: batchB._id,
              quantity: 10,
            },
          ],
        },
        businessA._id,
      ),
      {
        message:
          "Batch not found or does not belong to this business and product",
      },
    );
  });

  it("should reject a batch belonging to a different product", async () => {
    const anotherBatch = await Batch.create({
      productId: productA._id,
      businessId: businessA._id,
      batchNumber: "MOV-TENANT-BATCH-EXTRA",
      quantityReceived: 50,
      remainingQty: 50,
      unitCost: 20,
    });

    try {
      await assert.rejects(
        createStockMovement(
          {
            productId: productB._id,
            performedBy: userA._id,
            type: "stock_out",
            quantity: 10,
            reason: REASON,
            batchAllocations: [
              {
                batchId: anotherBatch._id,
                quantity: 10,
              },
            ],
          },
          businessA._id,
        ),
        {
          message: "Product not found or does not belong to this business",
        },
      );
    } finally {
      await Batch.deleteOne({ _id: anotherBatch._id });
    }
  });

  it("should reject a non-existent product", async () => {
    await assert.rejects(
      createStockMovement(
        {
          productId: new mongoose.Types.ObjectId(),
          performedBy: userA._id,
          type: "stock_out",
          quantity: 10,
          reason: REASON,
        },
        businessA._id,
      ),
      {
        message: "Product not found or does not belong to this business",
      },
    );
  });

  it("should reject a non-existent user", async () => {
    await assert.rejects(
      createStockMovement(
        {
          productId: productA._id,
          performedBy: new mongoose.Types.ObjectId(),
          type: "stock_out",
          quantity: 10,
          reason: REASON,
        },
        businessA._id,
      ),
      {
        message: "User not found or does not belong to this business",
      },
    );
  });

  it("should reject a non-existent batch", async () => {
    await assert.rejects(
      createStockMovement(
        {
          productId: productA._id,
          performedBy: userA._id,
          type: "stock_out",
          quantity: 10,
          reason: REASON,
          batchAllocations: [
            {
              batchId: new mongoose.Types.ObjectId(),
              quantity: 10,
            },
          ],
        },
        businessA._id,
      ),
      {
        message:
          "Batch not found or does not belong to this business and product",
      },
    );
  });
});
