import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import StockMovement from "../../src/models/StockMovement.js";

import testDatabaseConnection from "../../src/config/testDb.js";

describe("StockMovement Relationship Tests", () => {
  let business;
  let user;
  let product;
  let batch;
  let movement;

  const BUSINESS_PHONE = "9876578901";
  const USER_EMAIL = "movement-user@example.com";
  const PRODUCT_SKU = "MOVEMENT_REL001";
  const BATCH_NUMBER = "MOVEMENT-BATCH001";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await User.init();
    await Product.init();
    await Batch.init();
    await StockMovement.init();

    await StockMovement.deleteMany({
      reason: "Relationship Test Movement",
    });

    await Batch.deleteMany({ batchNumber: BATCH_NUMBER });
    await Product.deleteMany({ sku: PRODUCT_SKU });
    await User.deleteMany({ email: USER_EMAIL });
    await Business.deleteMany({ phone: BUSINESS_PHONE });
  });

  after(async () => {
    await StockMovement.deleteMany({
      reason: "Relationship Test Movement",
    });

    await Batch.deleteMany({ batchNumber: BATCH_NUMBER });
    await Product.deleteMany({ sku: PRODUCT_SKU });
    await User.deleteMany({ email: USER_EMAIL });
    await Business.deleteMany({ phone: BUSINESS_PHONE });

    await mongoose.disconnect();
  });

  it("should create a Business", async () => {
    business = await Business.create({
      name: "Movement Test Store",
      email: "movement-store@example.com",
      phone: BUSINESS_PHONE,
      address: "Rajkot, Gujarat",
    });

    assert.ok(business._id);
  });

  it("should create a User linked to Business", async () => {
    user = await User.create({
      name: "Movement Test Owner",
      email: USER_EMAIL,
      password: "test-password-only",
      businessId: business._id,
      role: "owner",
    });

    assert.ok(user._id);

    assert.equal(user.businessId.toString(), business._id.toString());
  });

  it("should create a Product linked to Business", async () => {
    product = await Product.create({
      name: "Movement Test Product",
      sku: PRODUCT_SKU,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: business._id,
      unit: "kg",
    });

    assert.ok(product._id);
  });

  it("should create a Batch linked to Product and Business", async () => {
    batch = await Batch.create({
      productId: product._id,
      businessId: business._id,
      batchNumber: BATCH_NUMBER,
      quantityReceived: 100,
      remainingQty: 100,
      unitCost: 30,
    });

    assert.ok(batch._id);
  });

  it("should create a StockMovement with valid references", async () => {
    movement = await StockMovement.create({
      businessId: business._id,
      productId: product._id,
      performedBy: user._id,
      type: "stock_in",
      quantity: 100,
      reason: "Relationship Test Movement",
      batchAllocations: [
        {
          batchId: batch._id,
          quantity: 100,
        },
      ],
    });

    assert.ok(movement._id);

    assert.equal(movement.businessId.toString(), business._id.toString());

    assert.equal(movement.productId.toString(), product._id.toString());

    assert.equal(movement.performedBy.toString(), user._id.toString());
  });

  it("should populate Business reference", async () => {
    const result = await StockMovement.findById(movement._id).populate(
      "businessId",
    );

    assert.equal(result.businessId.name, "Movement Test Store");
  });

  it("should populate Product reference", async () => {
    const result = await StockMovement.findById(movement._id).populate(
      "productId",
    );

    assert.equal(result.productId.name, "Movement Test Product");
  });

  it("should populate User reference", async () => {
    const result = await StockMovement.findById(movement._id).populate(
      "performedBy",
    );

    assert.equal(result.performedBy.name, "Movement Test Owner");
  });

  it("should populate Batch reference inside batchAllocations", async () => {
    const result = await StockMovement.findById(movement._id).populate(
      "batchAllocations.batchId",
    );

    assert.ok(result.batchAllocations[0].batchId);

    assert.equal(result.batchAllocations[0].batchId.batchNumber, BATCH_NUMBER);
  });
});
