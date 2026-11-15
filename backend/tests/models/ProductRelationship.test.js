import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Product from "../../src/models/Product.js";

describe("Product Relationship Tests", () => {
  it("should reference the Business model", () => {
    assert.equal(Product.schema.path("businessId").options.ref, "Business");
  });

  it("should reference the Category model", () => {
    assert.equal(Product.schema.path("categoryId").options.ref, "Category");
  });

  it("should require businessId", () => {
    assert.equal(Product.schema.path("businessId").isRequired, true);
  });

  it("should require categoryId", () => {
    assert.equal(Product.schema.path("categoryId").isRequired, true);
  });

  it("should use ObjectId for categoryId", () => {
    assert.equal(Product.schema.path("categoryId").instance, "ObjectId");
  });

  it("should have a compound unique index for businessId and SKU", () => {
    const indexes = Product.schema.indexes();

    const indexExists = indexes.some(([fields, options]) => {
      return (
        fields.businessId === 1 && fields.sku === 1 && options.unique === true
      );
    });

    assert.equal(indexExists, true);
  });
});
