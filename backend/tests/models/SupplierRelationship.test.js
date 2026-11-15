import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Supplier from "../../src/models/Supplier.js";

describe("Supplier Relationship Tests", () => {
  it("should reference the Business model", () => {
    assert.equal(Supplier.schema.path("businessId").options.ref, "Business");
  });

  it("should require businessId", () => {
    assert.equal(Supplier.schema.path("businessId").isRequired, true);
  });

  it("should use ObjectId for businessId", () => {
    assert.equal(Supplier.schema.path("businessId").instance, "ObjectId");
  });

  it("should have a compound unique index for businessId and phone", () => {
    const indexes = Supplier.schema.indexes();

    const indexExists = indexes.some(([fields, options]) => {
      return (
        fields.businessId === 1 && fields.phone === 1 && options.unique === true
      );
    });

    assert.equal(indexExists, true);
  });
});
