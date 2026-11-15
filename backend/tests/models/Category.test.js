import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Category from "../../src/models/Category.js";

describe("Category Model Tests", () => {
  // Test 1: Valid category data
  it("should accept valid category data", async () => {
    const category = new Category({
      name: "Groceries",
      description: "Daily grocery products",
      businessId: "691234567890123456789012",
    });

    await assert.doesNotReject(async () => {
      await category.validate();
    });
  });

  // Test 2: Missing name
  it("should reject a category when name is missing", async () => {
    const category = new Category({
      description: "Daily grocery products",
      businessId: "691234567890123456789012",
    });

    await assert.rejects(async () => {
      await category.validate();
    });
  });

  // Test 3: Missing businessId
  it("should reject a category when businessId is missing", async () => {
    const category = new Category({
      name: "Groceries",
      description: "Daily grocery products",
    });

    await assert.rejects(async () => {
      await category.validate();
    });
  });

  // Test 4: Trim category name
  it("should remove extra spaces from category name", () => {
    const category = new Category({
      name: "  Groceries  ",
      businessId: "691234567890123456789012",
    });

    assert.equal(category.name, "groceries");
  });

  // Test 5: Trim description
  it("should remove extra spaces from description", () => {
    const category = new Category({
      name: "Groceries",
      description: "  Daily grocery products  ",
      businessId: "691234567890123456789012",
    });

    assert.equal(category.description, "Daily grocery products");
  });

  // Test 6: Description is optional
  it("should accept category without description", async () => {
    const category = new Category({
      name: "Groceries",
      businessId: "691234567890123456789012",
    });

    await assert.doesNotReject(async () => {
      await category.validate();
    });
  });

  // Test 7: Empty name
  it("should reject an empty category name", async () => {
    const category = new Category({
      name: "",
      businessId: "691234567890123456789012",
    });

    await assert.rejects(async () => {
      await category.validate();
    });
  });
});
