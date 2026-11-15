import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Batch from "../../src/models/Batch.js";

describe("Batch Relationship Tests", () => {
  it("should reference the Business model", () => {
    assert.equal(Batch.schema.path("businessId").options.ref, "Business");
  });

  it("should reference the Product model", () => {
    assert.equal(Batch.schema.path("productId").options.ref, "Product");
  });

  it("should reference the Supplier model", () => {
    assert.equal(Batch.schema.path("supplierId").options.ref, "Supplier");
  });

  it("should require businessId", () => {
    assert.equal(Batch.schema.path("businessId").isRequired, true);
  });

  it("should require productId", () => {
    assert.equal(Batch.schema.path("productId").isRequired, true);
  });

  it("should keep supplierId optional", () => {
    const supplierIdPath = Batch.schema.path("supplierId");

    assert.notEqual(supplierIdPath.isRequired, true);
  });
});
