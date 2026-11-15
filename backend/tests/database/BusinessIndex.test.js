import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import testDatabaseConnection from "../../src/config/testDb.js";

const TEST_PHONE = "9876543210";

describe("Business Database Index Tests", () => {
  before(async () => {
    await testDatabaseConnection();

    // Wait until MongoDB creates the schema indexes
    await Business.init();

    // Clean up only this test's sample phone number
    await Business.deleteMany({ phone: TEST_PHONE });
  });

  after(async () => {
    await Business.deleteMany({ phone: TEST_PHONE });
    await mongoose.disconnect();
  });

  it("should reject duplicate business phone numbers", async () => {
    await Business.create({
      name: "Business One",
      email: "business1@example.com",
      phone: TEST_PHONE,
      address: "Ahmedabad",
    });

    await assert.rejects(
      Business.create({
        name: "Business Two",
        email: "business2@example.com",
        phone: TEST_PHONE,
        address: "Rajkot",
      }),
      (error) => error.code === 11000,
    );
  });
});
