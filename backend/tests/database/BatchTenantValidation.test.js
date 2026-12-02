import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import Warehouse from "../../src/models/Warehouse.js";

import createBatch from "../../src/services/batchService.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Batch Tenant Validation Tests", () => {
  let businessA;
  let businessB;

  let productA;
  let productB;
  let warehouseA;
  let warehouseB;

  const PHONE_A = "9876623456";
  const PHONE_B = "9876634567";

  const SKU_A = "BATCH_TENANT_A";
  const SKU_B = "BATCH_TENANT_B";

  const BATCH_NUMBERS = [
    "TENANT-BATCH-001",
    "TENANT-BATCH-002",
    "TENANT-BATCH-003",
    "TENANT-BATCH-004",
    "TENANT-BATCH-005",
  ];

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await Product.init();
    await Warehouse.init();
    await Batch.init();

    await Batch.deleteMany({
      batchNumber: { $in: BATCH_NUMBERS },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    // Create two businesses
    businessA = await Business.create({
      name: "Batch Tenant Business A",
      email: "batch-tenant-a@example.com",
      phone: PHONE_A,
      address: "Rajkot, Gujarat",
    });

    businessB = await Business.create({
      name: "Batch Tenant Business B",
      email: "batch-tenant-b@example.com",
      phone: PHONE_B,
      address: "Ahmedabad, Gujarat",
    });

    // Create products
    productA = await Product.create({
      name: "Business A Rice",
      sku: SKU_A,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessA._id,
      unit: "kg",
    });

    productB = await Product.create({
      name: "Business B Rice",
      sku: SKU_B,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessB._id,
      unit: "kg",
    });

    warehouseA = await Warehouse.create({ businessId: businessA._id, code: "BATCH-A", name: "Business A Warehouse" });
    warehouseB = await Warehouse.create({ businessId: businessB._id, code: "BATCH-B", name: "Business B Warehouse" });
  });

  after(async () => {
    await Batch.deleteMany({
      batchNumber: { $in: BATCH_NUMBERS },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await Warehouse.deleteMany({ _id: { $in: [warehouseA?._id, warehouseB?._id].filter(Boolean) } });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    await mongoose.disconnect();
  });

  it("should create a batch using its own business product and warehouse", async () => {
    const batch = await createBatch(
      {
        productId: productA._id,
        warehouseId: warehouseA._id,
        batchNumber: BATCH_NUMBERS[0],
        quantityReceived: 100,
        remainingQty: 100,
        unitCost: 50,
      },
      businessA._id,
    );

    assert.ok(batch._id);

    assert.equal(batch.businessId.toString(), businessA._id.toString());

    assert.equal(batch.productId.toString(), productA._id.toString());

  });

  it("should reject a product belonging to another business", async () => {
    await assert.rejects(
      createBatch(
        {
          productId: productB._id,
          warehouseId: warehouseA._id,
          batchNumber: BATCH_NUMBERS[1],
          quantityReceived: 50,
          remainingQty: 50,
          unitCost: 40,
        },
        businessA._id,
      ),
      {
        message: "Product not found or does not belong to this business",
      },
    );

    const batch = await Batch.findOne({
      batchNumber: BATCH_NUMBERS[1],
    });

    assert.equal(batch, null);
  });

  it("should reject a non-existent product", async () => {
    const fakeProductId = new mongoose.Types.ObjectId();

    await assert.rejects(
      createBatch(
        {
          productId: fakeProductId,
          warehouseId: warehouseA._id,
          batchNumber: BATCH_NUMBERS[3],
          quantityReceived: 50,
          remainingQty: 50,
          unitCost: 40,
        },
        businessA._id,
      ),
      {
        message: "Product not found or does not belong to this business",
      },
    );

    const batch = await Batch.findOne({
      batchNumber: BATCH_NUMBERS[3],
    });

    assert.equal(batch, null);
  });

});
