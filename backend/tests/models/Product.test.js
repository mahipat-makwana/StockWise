import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Product from "../../src/models/Product.js";

describe("Product Model Tests", () => {
  // Test 1: Valid product data
  it("should accept valid product data", async () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      description: "Premium quality rice",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
      reorderLevel: 10,
      expiryTracking: true,
    });

    await assert.doesNotReject(async () => {
      await product.validate();
    });
  });

  // Test 2: Missing name
  it("should reject a product when name is missing", async () => {
    const product = new Product({
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    await assert.rejects(async () => {
      await product.validate();
    });
  });

  // Test 3: Missing SKU
  it("should reject a product when SKU is missing", async () => {
    const product = new Product({
      name: "Rice",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    await assert.rejects(async () => {
      await product.validate();
    });
  });

  // Test 4: Missing categoryId
  it("should reject a product when categoryId is missing", async () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    await assert.rejects(async () => {
      await product.validate();
    });
  });

  // Test 5: Missing businessId
  it("should reject a product when businessId is missing", async () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      unit: "kg",
    });

    await assert.rejects(async () => {
      await product.validate();
    });
  });

  // Test 6: Missing unit
  it("should reject a product when unit is missing", async () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
    });

    await assert.rejects(async () => {
      await product.validate();
    });
  });

  // Test 7: Negative reorderLevel
  it("should reject a negative reorderLevel", async () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
      reorderLevel: -5,
    });

    await assert.rejects(async () => {
      await product.validate();
    });
  });

  // Test 8: Default reorderLevel
  it("should assign zero as the default reorderLevel", () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    assert.equal(product.reorderLevel, 0);
  });

  // Test 9: Default expiryTracking
  it("should assign false as the default expiryTracking", () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    assert.equal(product.expiryTracking, false);
  });

  // Test 10: Trim product name
  it("should remove extra spaces from product name", () => {
    const product = new Product({
      name: "  Rice  ",
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    assert.equal(product.name, "Rice");
  });

  // Test 11: Convert SKU to uppercase
  it("should convert SKU to uppercase", () => {
    const product = new Product({
      name: "Rice",
      sku: "rice001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    assert.equal(product.sku, "RICE001");
  });

  // Test 12: Trim SKU
  it("should remove extra spaces from SKU", () => {
    const product = new Product({
      name: "Rice",
      sku: "  RICE001  ",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    assert.equal(product.sku, "RICE001");
  });

  // Test 13: Optional description
  it("should accept a product without description", async () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    await assert.doesNotReject(async () => {
      await product.validate();
    });
  });

  // Test 14: Trim description
  it("should remove extra spaces from description", () => {
    const product = new Product({
      name: "Rice",
      sku: "RICE001",
      description: "  Premium quality rice  ",
      categoryId: "691234567890123456789012",
      businessId: "691234567890123456789013",
      unit: "kg",
    });

    assert.equal(product.description, "Premium quality rice");
  });
});
