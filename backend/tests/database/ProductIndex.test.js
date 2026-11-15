import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Product from "../../src/models/Product.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Product Database Index Tests", () => {
  const businessOne = new mongoose.Types.ObjectId();
  const businessTwo = new mongoose.Types.ObjectId();

  const TEST_SKU = "INDEXTEST001";
  const categoryId = new mongoose.Types.ObjectId();

  before(async () => {
    await testDatabaseConnection();
    await Product.init();

    await Product.deleteMany({
      sku: TEST_SKU,
      businessId: { $in: [businessOne, businessTwo] },
    });
  });

  after(async () => {
    await Product.deleteMany({
      sku: TEST_SKU,
      businessId: { $in: [businessOne, businessTwo] },
    });

    await mongoose.disconnect();
  });

  // Test 1: Reject duplicate SKU within the same business
  it("should reject duplicate SKU within the same business", async () => {
    await Product.create({
      name: "Rice",
      sku: TEST_SKU,
      categoryId,
      businessId: businessOne,
      unit: "kg",
    });

    await assert.rejects(
      Product.create({
        name: "Basmati Rice",
        sku: TEST_SKU,
        categoryId,
        businessId: businessOne,
        unit: "kg",
      }),
      (error) => error.code === 11000,
    );
  });

  // Test 2: Allow the same SKU in different businesses
  it("should allow the same SKU in different businesses", async () => {
    const product = await Product.create({
      name: "Rice",
      sku: TEST_SKU.toLowerCase(),
      categoryId,
      businessId: businessTwo,
      unit: "kg",
    });

    assert.equal(product.sku, TEST_SKU);

    assert.equal(product.businessId.toString(), businessTwo.toString());
  });
});
