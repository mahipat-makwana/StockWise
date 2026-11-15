import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";

import testDatabaseConnection from "../../src/config/testDb.js";
import Business from "../../src/models/Business.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import allocateStockFEFO from "../../src/services/fefoService.js";

dotenv.config();

describe("FEFO Service Tests", () => {
  let business;
  let anotherBusiness;
  let product;
  let anotherProduct;

  const testSuffix = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;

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
  }) => {
    const receivedAt = new Date();
    receivedAt.setDate(receivedAt.getDate() - receivedDaysAgo);

    return Batch.create({
      productId: product._id,
      businessId: business._id,
      batchNumber: `${batchNumber}_${testSuffix}`,
      quantityReceived: quantity,
      remainingQty: quantity,
      unitCost: 10,
      expiryDate,
      receivedAt,
    });
  };

  before(async () => {
    await testDatabaseConnection();

    await Promise.all([Business.init(), Product.init(), Batch.init()]);

    business = await Business.create({
      name: `FEFO Test Business ${testSuffix}`,
      email: `fefo_${testSuffix}@example.com`,
      phone: "7" + String(Date.now()).slice(-9),
      address: "Test Address",
    });

    anotherBusiness = await Business.create({
      name: `Another FEFO Business ${testSuffix}`,
      email: `another_fefo_${testSuffix}@example.com`,
      phone: "8" + String(Date.now()).slice(-9),
      address: "Another Test Address",
    });

    // A category ID is sufficient here because this service
    // tests FEFO allocation, not category ownership.
    product = await Product.create({
      name: "FEFO Test Product",
      sku: `FEFO_${testSuffix}`,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: business._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });

    anotherProduct = await Product.create({
      name: "Another FEFO Product",
      sku: `OTHER_FEFO_${testSuffix}`,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: anotherBusiness._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });
  });

  beforeEach(async () => {
    await Batch.deleteMany({
      businessId: business?._id,
    });
  });

  after(async () => {
    if (business?._id) {
      await Batch.deleteMany({ businessId: business._id });
      await Product.deleteMany({ businessId: business._id });
      await Business.deleteOne({ _id: business._id });
    }

    if (anotherBusiness?._id) {
      await Product.deleteMany({
        businessId: anotherBusiness._id,
      });
      await Business.deleteOne({ _id: anotherBusiness._id });
    }

    await mongoose.disconnect();
  });

  it("should allocate stock from the earliest expiry batch first", async () => {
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

    const allocations = await allocateStockFEFO(
      { productId: product._id, quantity: 10 },
      business._id,
    );

    assert.equal(allocations.length, 1);
    assert.equal(
      allocations[0].batchId.toString(),
      earlierBatch._id.toString(),
    );
    assert.equal(allocations[0].quantity, 10);
  });

  it("should allocate stock across multiple batches when necessary", async () => {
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

    const allocations = await allocateStockFEFO(
      { productId: product._id, quantity: 35 },
      business._id,
    );

    assert.equal(allocations.length, 2);

    assert.equal(allocations[0].batchId.toString(), firstBatch._id.toString());
    assert.equal(allocations[0].quantity, 20);

    assert.equal(allocations[1].batchId.toString(), secondBatch._id.toString());
    assert.equal(allocations[1].quantity, 15);
  });

  it("should use receivedAt to break ties when expiry dates match", async () => {
    const sameExpiry = makeFutureDate(20);

    const newerBatch = await createBatch({
      batchNumber: "TIE_NEWER",
      quantity: 10,
      expiryDate: sameExpiry,
      receivedDaysAgo: 1,
    });

    const olderBatch = await createBatch({
      batchNumber: "TIE_OLDER",
      quantity: 10,
      expiryDate: sameExpiry,
      receivedDaysAgo: 5,
    });

    const allocations = await allocateStockFEFO(
      { productId: product._id, quantity: 5 },
      business._id,
    );

    assert.equal(allocations[0].batchId.toString(), olderBatch._id.toString());
    assert.notEqual(
      allocations[0].batchId.toString(),
      newerBatch._id.toString(),
    );
  });

  it("should exclude expired batches from allocation", async () => {
    await createBatch({
      batchNumber: "EXPIRED",
      quantity: 100,
      expiryDate: makeFutureDate(-5),
    });

    const validBatch = await createBatch({
      batchNumber: "VALID",
      quantity: 20,
      expiryDate: makeFutureDate(10),
    });

    const allocations = await allocateStockFEFO(
      { productId: product._id, quantity: 10 },
      business._id,
    );

    assert.equal(allocations.length, 1);
    assert.equal(allocations[0].batchId.toString(), validBatch._id.toString());
  });

  it("should allocate expiry-tracked batches before batches without expiry dates", async () => {
    const noExpiryBatch = await createBatch({
      batchNumber: "NO_EXPIRY",
      quantity: 20,
      expiryDate: undefined,
    });

    const expiryBatch = await createBatch({
      batchNumber: "WITH_EXPIRY",
      quantity: 20,
      expiryDate: makeFutureDate(10),
    });

    const allocations = await allocateStockFEFO(
      { productId: product._id, quantity: 25 },
      business._id,
    );

    assert.equal(allocations.length, 2);

    assert.equal(allocations[0].batchId.toString(), expiryBatch._id.toString());
    assert.equal(allocations[0].quantity, 20);

    assert.equal(
      allocations[1].batchId.toString(),
      noExpiryBatch._id.toString(),
    );
    assert.equal(allocations[1].quantity, 5);
  });

  it("should reject allocation when non-expired stock is insufficient", async () => {
    await createBatch({
      batchNumber: "INSUFFICIENT_EXPIRED",
      quantity: 100,
      expiryDate: makeFutureDate(-5),
    });

    await createBatch({
      batchNumber: "INSUFFICIENT_VALID",
      quantity: 10,
      expiryDate: makeFutureDate(10),
    });

    await assert.rejects(
      allocateStockFEFO({ productId: product._id, quantity: 20 }, business._id),
      { message: "Insufficient non-expired stock" },
    );
  });

  it("should reject zero or negative requested quantity", async () => {
    await assert.rejects(
      allocateStockFEFO({ productId: product._id, quantity: 0 }, business._id),
      { message: "Quantity must be greater than zero" },
    );

    await assert.rejects(
      allocateStockFEFO({ productId: product._id, quantity: -5 }, business._id),
      { message: "Quantity must be greater than zero" },
    );
  });

  it("should reject a product belonging to another business", async () => {
    await assert.rejects(
      allocateStockFEFO(
        { productId: anotherProduct._id, quantity: 5 },
        business._id,
      ),
      {
        message: "Product not found or does not belong to this business",
      },
    );
  });
});
