import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import Warehouse from "../../src/models/Warehouse.js";

import testDatabaseConnection from "../../src/config/testDb.js";

describe("Batch Relationship Tests", () => {
  let business;
  let product;
  let warehouse;
  let batch;

  const TEST_PHONE = "9876556789";
  const TEST_SKU = "BATCH_REL001";
  const TEST_BATCH_NUMBER = "BATCH-REL-001";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await Product.init();
    await Warehouse.init();
    await Batch.init();

    await Batch.deleteMany({ batchNumber: TEST_BATCH_NUMBER });
    await Product.deleteMany({ sku: TEST_SKU });
    await Warehouse.deleteMany({ code: "BATCH-REL" });
    await Business.deleteMany({ phone: TEST_PHONE });
  });

  after(async () => {
    await Batch.deleteMany({ batchNumber: TEST_BATCH_NUMBER });
    await Product.deleteMany({ sku: TEST_SKU });
    await Warehouse.deleteMany({ code: "BATCH-REL" });
    await Business.deleteMany({ phone: TEST_PHONE });

    await mongoose.disconnect();
  });

  it("should create a Business", async () => {
    business = await Business.create({
      name: "Batch Test Store",
      email: "batch-store@example.com",
      phone: TEST_PHONE,
      address: "Rajkot, Gujarat",
    });

    assert.ok(business._id);
  });

  it("should create a Product linked to Business", async () => {
    product = await Product.create({
      name: "Batch Test Rice",
      sku: TEST_SKU,
      businessId: business._id,
      categoryId: new mongoose.Types.ObjectId(),
      unit: "kg",
    });

    assert.ok(product._id);

    assert.equal(product.businessId.toString(), business._id.toString());
  });

  it("should create a warehouse linked to Business", async () => {
    warehouse = await Warehouse.create({
      businessId: business._id,
      code: "BATCH-REL",
      name: "Batch Test Warehouse",
    });
    assert.ok(warehouse._id);
  });

  it("should create a Batch linked to Product, Warehouse and Business", async () => {
    batch = await Batch.create({
      productId: product._id,
      businessId: business._id,
      warehouseId: warehouse._id,
      batchNumber: TEST_BATCH_NUMBER,
      quantityReceived: 100,
      remainingQty: 100,
      unitCost: 50,
      expiryDate: new Date("2027-12-31"),
    });

    assert.ok(batch._id);

    assert.equal(batch.productId.toString(), product._id.toString());

    assert.equal(batch.businessId.toString(), business._id.toString());
  });

  it("should populate Product reference", async () => {
    const populatedBatch = await Batch.findById(batch._id).populate(
      "productId",
    );

    assert.ok(populatedBatch.productId);

    assert.equal(populatedBatch.productId.name, "Batch Test Rice");
  });

  it("should populate Business reference", async () => {
    const populatedBatch = await Batch.findById(batch._id).populate(
      "businessId",
    );

    assert.ok(populatedBatch.businessId);

    assert.equal(populatedBatch.businessId.name, "Batch Test Store");
  });

  it("should allow a second batch for the same product", async () => {
    const additionalBatch = await Batch.create({
      productId: product._id,
      businessId: business._id,
      warehouseId: warehouse._id,
      batchNumber: "BATCH-REL-OPTIONAL",
      quantityReceived: 50,
      remainingQty: 50,
      unitCost: 40,
    });

    assert.ok(additionalBatch._id);

    await Batch.deleteOne({ _id: additionalBatch._id });
  });
});
