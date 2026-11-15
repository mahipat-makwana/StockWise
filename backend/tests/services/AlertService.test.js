import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";

import testDatabaseConnection from "../../src/config/testDb.js";

import Business from "../../src/models/Business.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import Alert from "../../src/models/Alert.js";

import generateInventoryAlerts from "../../src/services/alertService.js";

dotenv.config();

describe("Inventory Alert Service Tests", () => {
  let business;
  let product;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;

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

  const makeDate = (daysFromToday) => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromToday);
    date.setHours(12, 0, 0, 0);
    return date;
  };

  before(async () => {
    await testDatabaseConnection();

    await Promise.all([
      Business.init(),
      Product.init(),
      Batch.init(),
      Alert.init(),
    ]);

    business = await Business.create({
      name: `Alert Test Business ${suffix}`,
      email: `alert_${suffix}@example.com`,
      phone: "7" + String(Date.now()).slice(-9),
      address: "Test Address",
    });
  });

  beforeEach(async () => {
    await Alert.deleteMany({ businessId: business._id });
    await Batch.deleteMany({ businessId: business._id });
    await Product.deleteMany({ businessId: business._id });

    product = await Product.create({
      name: "Alert Test Product",
      sku: `ALERT_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: business._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });
  });

  after(async () => {
    if (business?._id) {
      await Alert.deleteMany({ businessId: business._id });
      await Batch.deleteMany({ businessId: business._id });
      await Product.deleteMany({ businessId: business._id });
      await Business.deleteOne({ _id: business._id });
    }

    await mongoose.disconnect();
  });

  it("should generate a low-stock alert", async () => {
    await createBatch({
      batchNumber: "LOW_STOCK",
      quantity: 3,
    });

    const result = await generateInventoryAlerts(business._id);

    const alert = await Alert.findOne({
      businessId: business._id,
      type: "low_stock",
      status: "active",
    });

    assert.ok(alert);
    assert.equal(result.generated, 1);
    assert.match(alert.message, /low stock/i);
  });

  it("should generate a near-expiry alert", async () => {
    await createBatch({
      batchNumber: "NEAR_EXPIRY",
      quantity: 10,
      expiryDate: makeDate(10),
    });

    const result = await generateInventoryAlerts(business._id);

    const alert = await Alert.findOne({
      businessId: business._id,
      type: "near_expiry",
      status: "active",
    });

    assert.ok(alert);
    assert.equal(result.generated, 1);
  });

  it("should generate an expired-stock alert", async () => {
    await createBatch({
      batchNumber: "EXPIRED",
      quantity: 10,
      expiryDate: makeDate(-5),
    });

    const result = await generateInventoryAlerts(business._id);

    const alert = await Alert.findOne({
      businessId: business._id,
      type: "expired_stock",
      status: "active",
    });

    assert.ok(alert);
    assert.ok(result.generated >= 1);
  });

  it("should not create duplicate alerts when checked repeatedly", async () => {
    await createBatch({
      batchNumber: "DUPLICATE",
      quantity: 3,
    });

    await generateInventoryAlerts(business._id);
    await generateInventoryAlerts(business._id);

    const count = await Alert.countDocuments({
      businessId: business._id,
      type: "low_stock",
    });

    assert.equal(count, 1);
  });

  it("should resolve a low-stock alert when stock is replenished", async () => {
    await createBatch({
      batchNumber: "REPLENISH",
      quantity: 3,
    });

    await generateInventoryAlerts(business._id);

    await Batch.updateMany(
      {
        productId: product._id,
        businessId: business._id,
      },
      {
        $inc: {
          remainingQty: 20,
          quantityReceived: 20,
        },
      },
    );

    const result = await generateInventoryAlerts(business._id);

    const alert = await Alert.findOne({
      businessId: business._id,
      type: "low_stock",
    });

    assert.equal(alert.status, "resolved");
    assert.equal(result.resolved, 1);
  });

  it("should not generate a low-stock alert when stock is sufficient", async () => {
    await createBatch({
      batchNumber: "SUFFICIENT",
      quantity: 50,
    });

    await generateInventoryAlerts(business._id);

    const count = await Alert.countDocuments({
      businessId: business._id,
      type: "low_stock",
      status: "active",
    });

    assert.equal(count, 0);
  });

  it("should exclude expired stock when calculating available quantity", async () => {
    await createBatch({
      batchNumber: "EXPIRED_STOCK",
      quantity: 100,
      expiryDate: makeDate(-5),
    });

    await generateInventoryAlerts(business._id);

    const alert = await Alert.findOne({
      businessId: business._id,
      type: "low_stock",
      status: "active",
    });

    assert.ok(alert);
    assert.match(alert.message, /Available quantity: 0/);
  });

  it("should reject an invalid near-expiry period", async () => {
    await assert.rejects(generateInventoryAlerts(business._id, -5), {
      message: "Near-expiry days must be a non-negative integer",
    });
  });
});
