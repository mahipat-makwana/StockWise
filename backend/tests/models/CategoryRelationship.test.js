import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Category from "../../src/models/Category.js";

describe("Category Relationship Tests", () => {
  it("should reference the Business model", () => {
    assert.equal(Category.schema.path("businessId").options.ref, "Business");
  });

  it("should require businessId", () => {
    assert.equal(Category.schema.path("businessId").isRequired, true);
  });

  it("should use ObjectId for businessId", () => {
    assert.equal(Category.schema.path("businessId").instance, "ObjectId");
  });

  it("should have a compound unique index for businessId and name", () => {
    const indexes = Category.schema.indexes();

    const indexExists = indexes.some(([fields, options]) => {
      return (
        fields.businessId === 1 && fields.name === 1 && options.unique === true
      );
    });

    assert.equal(indexExists, true);
  });
});
