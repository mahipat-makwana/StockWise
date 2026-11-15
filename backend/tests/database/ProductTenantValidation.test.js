import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import Category from "../../src/models/Category.js";
import Product from "../../src/models/Product.js";

import createProduct from "../../src/services/productService.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Product Tenant Validation Tests", () => {
  let businessA;
  let businessB;
  let categoryA;
  let categoryB;

  const PHONE_A = "9876601234";
  const PHONE_B = "9876612345";

  const SKU_VALID = "TENANT_VALID001";
  const SKU_INVALID = "TENANT_INVALID001";
  const SKU_MISSING = "TENANT_MISSING001";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await Category.init();
    await Product.init();

    await Product.deleteMany({
      sku: { $in: [SKU_VALID, SKU_INVALID, SKU_MISSING] },
    });

    await Category.deleteMany({
      name: {
        $in: ["tenant category a", "tenant category b"],
      },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    businessA = await Business.create({
      name: "Tenant Validation Business A",
      email: "validation-a@example.com",
      phone: PHONE_A,
      address: "Rajkot, Gujarat",
    });

    businessB = await Business.create({
      name: "Tenant Validation Business B",
      email: "validation-b@example.com",
      phone: PHONE_B,
      address: "Ahmedabad, Gujarat",
    });

    categoryA = await Category.create({
      name: "Tenant Category A",
      businessId: businessA._id,
    });

    categoryB = await Category.create({
      name: "Tenant Category B",
      businessId: businessB._id,
    });
  });

  after(async () => {
    await Product.deleteMany({
      sku: { $in: [SKU_VALID, SKU_INVALID, SKU_MISSING] },
    });

    await Category.deleteMany({
      name: {
        $in: ["tenant category a", "tenant category b"],
      },
    });

    await Business.deleteMany({
      phone: { $in: [PHONE_A, PHONE_B] },
    });

    await mongoose.disconnect();
  });

  it("should create a product using its own business category", async () => {
    const product = await createProduct(
      {
        name: "Valid Tenant Product",
        sku: SKU_VALID,
        categoryId: categoryA._id,
        unit: "kg",
      },
      businessA._id,
    );

    assert.ok(product._id);

    assert.equal(product.businessId.toString(), businessA._id.toString());

    assert.equal(product.categoryId.toString(), categoryA._id.toString());
  });

  it("should reject a category belonging to another business", async () => {
    await assert.rejects(
      createProduct(
        {
          name: "Invalid Tenant Product",
          sku: SKU_INVALID,
          categoryId: categoryB._id,
          unit: "kg",
        },
        businessA._id,
      ),
      {
        message: "Category not found or does not belong to this business",
      },
    );

    const product = await Product.findOne({ sku: SKU_INVALID });

    assert.equal(product, null);
  });

  it("should reject a non-existent category", async () => {
    const fakeCategoryId = new mongoose.Types.ObjectId();

    await assert.rejects(
      createProduct(
        {
          name: "Missing Category Product",
          sku: SKU_MISSING,
          categoryId: fakeCategoryId,
          unit: "kg",
        },
        businessA._id,
      ),
      {
        message: "Category not found or does not belong to this business",
      },
    );

    const product = await Product.findOne({ sku: SKU_MISSING });

    assert.equal(product, null);
  });
});
