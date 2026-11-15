import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";

import testDatabaseConnection from "../../src/config/testDb.js";

import Business from "../../src/models/Business.js";
import Product from "../../src/models/Product.js";
import Alert from "../../src/models/Alert.js";

import {
  getAlerts,
  resolveAlert,
} from "../../src/services/alertManagementService.js";

dotenv.config();

describe("Alert Management Service Tests", () => {
  let business;
  let anotherBusiness;
  let product;
  let anotherProduct;
  let alert;
  let anotherBusinessAlert;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;

  before(async () => {
    await testDatabaseConnection();

    await Promise.all([Business.init(), Product.init(), Alert.init()]);

    business = await Business.create({
      name: `Alert Management Business ${suffix}`,
      email: `alert_management_${suffix}@example.com`,
      phone: "7" + String(Date.now()).slice(-9),
      address: "Test Address",
    });

    anotherBusiness = await Business.create({
      name: `Another Alert Business ${suffix}`,
      email: `another_alert_${suffix}@example.com`,
      phone: "8" + String(Date.now()).slice(-9),
      address: "Another Address",
    });

    product = await Product.create({
      name: "Alert Management Product",
      sku: `ALERT_MGMT_${suffix}`,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: business._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });

    anotherProduct = await Product.create({
      name: "Another Alert Product",
      sku: `ANOTHER_ALERT_MGMT_${suffix}`,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: anotherBusiness._id,
      unit: "piece",
      reorderLevel: 5,
      expiryTracking: true,
    });
  });

  beforeEach(async () => {
    await Alert.deleteMany({
      businessId: {
        $in: [business._id, anotherBusiness._id],
      },
    });

    alert = await Alert.create({
      businessId: business._id,
      productId: product._id,
      alertKey: `low_stock:${product._id}`,
      type: "low_stock",
      message: "Product stock is low",
      status: "active",
    });

    anotherBusinessAlert = await Alert.create({
      businessId: anotherBusiness._id,
      productId: anotherProduct._id,
      alertKey: `low_stock:${anotherProduct._id}`,
      type: "low_stock",
      message: "Another business product stock is low",
      status: "active",
    });

    await Alert.create({
      businessId: business._id,
      productId: product._id,
      alertKey: `near_expiry:${product._id}`,
      type: "near_expiry",
      message: "Product is nearing expiry",
      status: "active",
    });

    await Alert.create({
      businessId: business._id,
      productId: product._id,
      alertKey: `expired_stock:${product._id}`,
      type: "expired_stock",
      message: "Product has expired stock",
      status: "resolved",
    });
  });

  after(async () => {
    if (business?._id) {
      await Alert.deleteMany({ businessId: business._id });
      await Product.deleteMany({ businessId: business._id });
      await Business.deleteOne({ _id: business._id });
    }

    if (anotherBusiness?._id) {
      await Alert.deleteMany({
        businessId: anotherBusiness._id,
      });
      await Product.deleteMany({
        businessId: anotherBusiness._id,
      });
      await Business.deleteOne({
        _id: anotherBusiness._id,
      });
    }

    await mongoose.disconnect();
  });

  it("should retrieve all alerts belonging to a business", async () => {
    const alerts = await getAlerts(business._id);

    assert.equal(alerts.length, 3);

    for (const item of alerts) {
      assert.equal(item.businessId.toString(), business._id.toString());
    }
  });

  it("should filter alerts by type", async () => {
    const alerts = await getAlerts(business._id, {
      type: "near_expiry",
    });

    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].type, "near_expiry");
  });

  it("should filter alerts by status", async () => {
    const alerts = await getAlerts(business._id, {
      status: "resolved",
    });

    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].status, "resolved");
  });

  it("should filter alerts by both type and status", async () => {
    const alerts = await getAlerts(business._id, {
      type: "low_stock",
      status: "active",
    });

    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].type, "low_stock");
    assert.equal(alerts[0].status, "active");
  });

  it("should reject an invalid alert type", async () => {
    await assert.rejects(
      getAlerts(business._id, {
        type: "invalid_type",
      }),
      { message: "Invalid alert type" },
    );
  });

  it("should reject an invalid alert status", async () => {
    await assert.rejects(
      getAlerts(business._id, {
        status: "pending",
      }),
      { message: "Invalid alert status" },
    );
  });

  it("should resolve an active alert", async () => {
    const resolvedAlert = await resolveAlert(alert._id, business._id);

    assert.equal(resolvedAlert.status, "resolved");
  });

  it("should not resolve an alert belonging to another business", async () => {
    await assert.rejects(resolveAlert(anotherBusinessAlert._id, business._id), {
      message: "Active alert not found",
    });

    const unchangedAlert = await Alert.findById(anotherBusinessAlert._id);

    assert.equal(unchangedAlert.status, "active");
  });

  it("should reject resolving an already resolved alert", async () => {
    const resolvedAlert = await Alert.findOne({
      businessId: business._id,
      status: "resolved",
    });

    await assert.rejects(resolveAlert(resolvedAlert._id, business._id), {
      message: "Active alert not found",
    });
  });
});
