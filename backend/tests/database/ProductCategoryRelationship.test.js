import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import Category from "../../src/models/Category.js";
import Product from "../../src/models/Product.js";

import testDatabaseConnection from "../../src/config/testDb.js";

describe("Product and Category Relationship Tests", () => {
  let business;
  let category;
  let product;

  const TEST_PHONE = "9876523456";
  const TEST_SKU = "RELATIONSHIP001";
  const TEST_CATEGORY = "Relationship Test Category";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await Category.init();
    await Product.init();

    await Product.deleteMany({ sku: TEST_SKU });
    await Category.deleteMany({ name: TEST_CATEGORY.toLowerCase() });
    await Business.deleteMany({ phone: TEST_PHONE });
  });

  after(async () => {
    await Product.deleteMany({ sku: TEST_SKU });
    await Category.deleteMany({ name: TEST_CATEGORY.toLowerCase() });
    await Business.deleteMany({ phone: TEST_PHONE });

    await mongoose.disconnect();
  });

  // Test 1: Create Business
  it("should create a Business document", async () => {
    business = await Business.create({
      name: "Product Test Store",
      email: "product-test@example.com",
      phone: TEST_PHONE,
      address: "Rajkot, Gujarat",
    });

    assert.ok(business._id);
  });

  // Test 2: Create Category
  it("should create a Category linked to Business", async () => {
    category = await Category.create({
      name: TEST_CATEGORY,
      businessId: business._id,
    });

    assert.ok(category._id);

    assert.equal(category.businessId.toString(), business._id.toString());
  });

  // Test 3: Create Product linked to Category
  it("should create a Product linked to Category", async () => {
    product = await Product.create({
      name: "Relationship Test Rice",
      sku: TEST_SKU,
      categoryId: category._id,
      businessId: business._id,
      unit: "kg",
    });

    assert.ok(product._id);

    assert.equal(product.categoryId.toString(), category._id.toString());
  });

  // Test 4: Populate Category reference
  it("should populate the Category reference", async () => {
    const populatedProduct = await Product.findById(product._id).populate(
      "categoryId",
    );

    assert.ok(populatedProduct.categoryId);

    assert.equal(populatedProduct.categoryId.name, TEST_CATEGORY.toLowerCase());
  });

  // Test 5: Verify Category ID
  it("should return the correct Category ID", async () => {
    const populatedProduct = await Product.findById(product._id).populate(
      "categoryId",
    );

    assert.equal(
      populatedProduct.categoryId._id.toString(),
      category._id.toString(),
    );
  });

  // Test 6: Verify same Business ownership
  it("should have matching Business IDs for Product and Category", async () => {
    const populatedProduct = await Product.findById(product._id).populate(
      "categoryId",
    );

    assert.equal(
      populatedProduct.businessId.toString(),
      populatedProduct.categoryId.businessId.toString(),
    );
  });
});
