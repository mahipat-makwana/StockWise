import { describe, it } from "node:test";
import assert from "node:assert/strict";
import User from "../../src/models/User.js";

describe("User Relationship Tests", () => {
  it("should reference the Business model", () => {
    assert.equal(User.schema.path("businessId").options.ref, "Business");
  });

  it("should require businessId", () => {
    assert.equal(User.schema.path("businessId").isRequired, true);
  });

  it("should use ObjectId for businessId", () => {
    assert.equal(User.schema.path("businessId").instance, "ObjectId");
  });
});
