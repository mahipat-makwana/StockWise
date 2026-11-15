import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import Category from "../../src/models/Category.js";
import Product from "../../src/models/Product.js";

import testDatabaseConnection from "../../src/config/testDb.js";

describe("Product and Business Relationship Tests", () => {
  let businessA;
  let businessB;
  let categoryA;
  let categoryB;
  let productA;

  const BUSINESS_A_PHONE = "9876534567";
  const BUSINESS_B_PHONE = "9876545678";

  const PRODUCT_SKU = "BUSINESS_TEST001";
  const CATEGORY_A_NAME = "Business A Category";
  const CATEGORY_B_NAME = "Business B Category";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await Category.init();
    await Product.init();

    // Remove previous test records
    await Product.deleteMany({ sku: PRODUCT_SKU });

    await Category.deleteMany({
      name: {
        $in: [CATEGORY_A_NAME.toLowerCase(), CATEGORY_B_NAME.toLowerCase()],
      },
    });

    await Business.deleteMany({
      phone: {
        $in: [BUSINESS_A_PHONE, BUSINESS_B_PHONE],
      },
    });
  });

  after(async () => {
    await Product.deleteMany({ sku: PRODUCT_SKU });

    await Category.deleteMany({
      name: {
        $in: [CATEGORY_A_NAME.toLowerCase(), CATEGORY_B_NAME.toLowerCase()],
      },
    });

    await Business.deleteMany({
      phone: {
        $in: [BUSINESS_A_PHONE, BUSINESS_B_PHONE],
      },
    });

    await mongoose.disconnect();
  });

  it("should create Business A", async () => {
    businessA = await Business.create({
      name: "Rajkot Grocery Store",
      email: "business-a@example.com",
      phone: BUSINESS_A_PHONE,
      address: "Rajkot, Gujarat",
    });

    assert.ok(businessA._id);
    assert.equal(businessA.phone, BUSINESS_A_PHONE);
  });

  it("should create Business B", async () => {
    businessB = await Business.create({
      name: "Ahmedabad Grocery Store",
      email: "business-b@example.com",
      phone: BUSINESS_B_PHONE,
      address: "Ahmedabad, Gujarat",
    });

    assert.ok(businessB._id);
    assert.equal(businessB.phone, BUSINESS_B_PHONE);

    assert.notEqual(businessA._id.toString(), businessB._id.toString());
  });

  it("should create Category A for Business A", async () => {
    categoryA = await Category.create({
      name: CATEGORY_A_NAME,
      businessId: businessA._id,
    });

    assert.ok(categoryA._id);

    assert.equal(categoryA.businessId.toString(), businessA._id.toString());
  });

  it("should create Category B for Business B", async () => {
    categoryB = await Category.create({
      name: CATEGORY_B_NAME,
      businessId: businessB._id,
    });

    assert.ok(categoryB._id);

    assert.equal(categoryB.businessId.toString(), businessB._id.toString());
  });

  it("should create Product A for Business A", async () => {
    productA = await Product.create({
      name: "Business A Test Product",
      sku: PRODUCT_SKU,
      categoryId: categoryA._id,
      businessId: businessA._id,
      unit: "kg",
    });

    assert.ok(productA._id);

    assert.equal(productA.businessId.toString(), businessA._id.toString());

    assert.equal(productA.categoryId.toString(), categoryA._id.toString());
  });

  it("should allow a Product to reference a Category from another Business at schema level", async () => {
    const mismatchedProduct = await Product.create({
      name: "Mismatched Business Product",
      sku: "BUSINESS_TEST002",
      categoryId: categoryB._id,
      businessId: businessA._id,
      unit: "kg",
    });

    assert.ok(mismatchedProduct._id);

    assert.equal(
      mismatchedProduct.businessId.toString(),
      businessA._id.toString(),
    );

    assert.equal(
      mismatchedProduct.categoryId.toString(),
      categoryB._id.toString(),
    );

    assert.notEqual(
      mismatchedProduct.businessId.toString(),
      categoryB.businessId.toString(),
    );

    await Product.deleteOne({ _id: mismatchedProduct._id });
  });
});
