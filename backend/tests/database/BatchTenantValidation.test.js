import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import Product from "../../src/models/Product.js";
import Supplier from "../../src/models/Supplier.js";
import Batch from "../../src/models/Batch.js";

import createBatch from "../../src/services/batchService.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Batch Tenant Validation Tests", () => {
  let businessA;
  let businessB;

  let productA;
  let productB;

  let supplierA;
  let supplierB;

  const PHONE_A = "9876623456";
  const PHONE_B = "9876634567";

  const SUPPLIER_PHONE_A = "9876645678";
  const SUPPLIER_PHONE_B = "9876656789";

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
    await Supplier.init();
    await Batch.init();

    await Batch.deleteMany({
      batchNumber: { $in: BATCH_NUMBERS },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await Supplier.deleteMany({
      phone: {
        $in: [SUPPLIER_PHONE_A, SUPPLIER_PHONE_B],
      },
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

    // Create suppliers
    supplierA = await Supplier.create({
      name: "Business A Supplier",
      phone: SUPPLIER_PHONE_A,
      businessId: businessA._id,
    });

    supplierB = await Supplier.create({
      name: "Business B Supplier",
      phone: SUPPLIER_PHONE_B,
      businessId: businessB._id,
    });
  });

  after(async () => {
    await Batch.deleteMany({
      batchNumber: { $in: BATCH_NUMBERS },
    });

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await Supplier.deleteMany({
      phone: {
        $in: [SUPPLIER_PHONE_A, SUPPLIER_PHONE_B],
      },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    await mongoose.disconnect();
  });

  it("should create a batch using its own business product and supplier", async () => {
    const batch = await createBatch(
      {
        productId: productA._id,
        supplierId: supplierA._id,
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

    assert.equal(batch.supplierId.toString(), supplierA._id.toString());
  });

  it("should reject a product belonging to another business", async () => {
    await assert.rejects(
      createBatch(
        {
          productId: productB._id,
          supplierId: supplierA._id,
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

  it("should reject a supplier belonging to another business", async () => {
    await assert.rejects(
      createBatch(
        {
          productId: productA._id,
          supplierId: supplierB._id,
          batchNumber: BATCH_NUMBERS[2],
          quantityReceived: 50,
          remainingQty: 50,
          unitCost: 40,
        },
        businessA._id,
      ),
      {
        message: "Supplier not found or does not belong to this business",
      },
    );

    const batch = await Batch.findOne({
      batchNumber: BATCH_NUMBERS[2],
    });

    assert.equal(batch, null);
  });

  it("should reject a non-existent product", async () => {
    const fakeProductId = new mongoose.Types.ObjectId();

    await assert.rejects(
      createBatch(
        {
          productId: fakeProductId,
          supplierId: supplierA._id,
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

  it("should reject a non-existent supplier", async () => {
    const fakeSupplierId = new mongoose.Types.ObjectId();

    await assert.rejects(
      createBatch(
        {
          productId: productA._id,
          supplierId: fakeSupplierId,
          batchNumber: BATCH_NUMBERS[4],
          quantityReceived: 50,
          remainingQty: 50,
          unitCost: 40,
        },
        businessA._id,
      ),
      {
        message: "Supplier not found or does not belong to this business",
      },
    );

    const batch = await Batch.findOne({
      batchNumber: BATCH_NUMBERS[4],
    });

    assert.equal(batch, null);
  });
});
