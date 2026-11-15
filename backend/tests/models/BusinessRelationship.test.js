import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Business from "../../src/models/Business.js";

describe("Business Relationship Tests", () => {
  it("should have the correct model name", () => {
    assert.equal(Business.modelName, "Business");
  });

  it("should contain required business fields", () => {
    const requiredFields = ["name", "email", "phone", "address"];

    requiredFields.forEach((field) => {
      assert.equal(Business.schema.path(field).isRequired, true);
    });
  });
});
