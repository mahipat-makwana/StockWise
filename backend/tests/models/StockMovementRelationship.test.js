import { describe, it } from "node:test";
import assert from "node:assert/strict";
import StockMovement from "../../src/models/StockMovement.js";

describe("StockMovement Relationship Tests", () => {
  it("should reference the Business model", () => {
    assert.equal(
      StockMovement.schema.path("businessId").options.ref,
      "Business",
    );
  });

  it("should reference the Product model", () => {
    assert.equal(StockMovement.schema.path("productId").options.ref, "Product");
  });

  it("should reference the User model", () => {
    assert.equal(StockMovement.schema.path("performedBy").options.ref, "User");
  });

  it("should require businessId", () => {
    assert.equal(StockMovement.schema.path("businessId").isRequired, true);
  });

  it("should require productId", () => {
    assert.equal(StockMovement.schema.path("productId").isRequired, true);
  });

  it("should require performedBy", () => {
    assert.equal(StockMovement.schema.path("performedBy").isRequired, true);
  });

  it("should reference Batch from batchAllocations", () => {
    const batchIdPath = StockMovement.schema.path("batchAllocations.batchId");

    assert.equal(batchIdPath.options.ref, "Batch");
  });
});
