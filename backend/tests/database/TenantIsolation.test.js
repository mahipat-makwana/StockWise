import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import Product from "../../src/models/Product.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Tenant Isolation Tests", () => {
  let businessA;
  let businessB;
  let productA;
  let productB;

  const PHONE_A = "9876589012";
  const PHONE_B = "9876590123";

  const SKU_A = "TENANT_TEST_A";
  const SKU_B = "TENANT_TEST_B";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await Product.init();

    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });
  });

  after(async () => {
    await Product.deleteMany({
      sku: { $in: [SKU_A, SKU_B] },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    await mongoose.disconnect();
  });

  it("should create Business A", async () => {
    businessA = await Business.create({
      name: "Tenant Business A",
      email: "tenant-a@example.com",
      phone: PHONE_A,
      address: "Rajkot, Gujarat",
    });

    assert.ok(businessA._id);
  });

  it("should create Business B", async () => {
    businessB = await Business.create({
      name: "Tenant Business B",
      email: "tenant-b@example.com",
      phone: PHONE_B,
      address: "Ahmedabad, Gujarat",
    });

    assert.ok(businessB._id);
    assert.notEqual(businessA._id.toString(), businessB._id.toString());
  });

  it("should create a Product for Business A", async () => {
    productA = await Product.create({
      name: "Tenant Product A",
      sku: SKU_A,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessA._id,
      unit: "kg",
    });

    assert.ok(productA._id);
  });

  it("should create a Product for Business B", async () => {
    productB = await Product.create({
      name: "Tenant Product B",
      sku: SKU_B,
      categoryId: new mongoose.Types.ObjectId(),
      businessId: businessB._id,
      unit: "kg",
    });

    assert.ok(productB._id);
  });

  it("should retrieve only Business A products", async () => {
    const products = await Product.find({
      businessId: businessA._id,
    });

    assert.equal(products.length, 1);
    assert.equal(products[0].sku, SKU_A);
  });

  it("should retrieve only Business B products", async () => {
    const products = await Product.find({
      businessId: businessB._id,
    });

    assert.equal(products.length, 1);
    assert.equal(products[0].sku, SKU_B);
  });

  it("should not return Business B products in Business A query", async () => {
    const products = await Product.find({
      businessId: businessA._id,
    });

    const businessBSkus = products.map((product) => product.sku);

    assert.equal(businessBSkus.includes(SKU_B), false);
  });

  it("should not return Business A products in Business B query", async () => {
    const products = await Product.find({
      businessId: businessB._id,
    });

    const businessASkus = products.map((product) => product.sku);

    assert.equal(businessASkus.includes(SKU_A), false);
  });
});
