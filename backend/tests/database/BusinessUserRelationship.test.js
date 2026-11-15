import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Business and User Relationship Tests", () => {
  let business;
  let user;

  const TEST_EMAIL = "relationship-test@example.com";
  const TEST_PHONE = "9876512345";

  before(async () => {
    await testDatabaseConnection();

    await Business.init();
    await User.init();

    // Clean up previous test records
    await User.deleteMany({ email: TEST_EMAIL });
    await Business.deleteMany({ phone: TEST_PHONE });
  });

  after(async () => {
    // Clean up test records
    await User.deleteMany({ email: TEST_EMAIL });
    await Business.deleteMany({ phone: TEST_PHONE });

    await mongoose.disconnect();
  });

  // Test 1: Create Business
  it("should create a Business document", async () => {
    business = await Business.create({
      name: "Relationship Test Store",
      email: "relationship-business@example.com",
      phone: TEST_PHONE,
      address: "Rajkot, Gujarat",
    });

    assert.ok(business._id);
    assert.equal(business.name, "Relationship Test Store");
  });

  // Test 2: Create User linked to Business
  it("should create a User linked to the Business", async () => {
    user = await User.create({
      name: "Test Owner",
      email: TEST_EMAIL,
      password: "testpassword123",
      businessId: business._id,
      role: "owner",
    });

    assert.ok(user._id);

    assert.equal(user.businessId.toString(), business._id.toString());
  });

  // Test 3: Retrieve User with populated Business
  it("should populate the Business reference", async () => {
    const populatedUser = await User.findById(user._id).populate("businessId");

    assert.ok(populatedUser.businessId);

    assert.equal(populatedUser.businessId.name, "Relationship Test Store");
  });

  // Test 4: Verify populated Business ID
  it("should return the correct Business ID", async () => {
    const populatedUser = await User.findById(user._id).populate("businessId");

    assert.equal(
      populatedUser.businessId._id.toString(),
      business._id.toString(),
    );
  });
});
