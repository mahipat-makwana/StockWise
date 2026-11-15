import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Supplier from "../../src/models/Supplier.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Supplier Database Index Tests", () => {
  const businessOne = new mongoose.Types.ObjectId();
  const businessTwo = new mongoose.Types.ObjectId();

  const TEST_PHONE = "9876501234";

  before(async () => {
    await testDatabaseConnection();
    await Supplier.init();

    await Supplier.deleteMany({
      phone: TEST_PHONE,
      businessId: { $in: [businessOne, businessTwo] },
    });
  });

  after(async () => {
    await Supplier.deleteMany({
      phone: TEST_PHONE,
      businessId: { $in: [businessOne, businessTwo] },
    });

    await mongoose.disconnect();
  });

  // Test 1: Reject duplicate phone within same business
  it("should reject duplicate supplier phone within the same business", async () => {
    await Supplier.create({
      name: "Supplier One",
      phone: TEST_PHONE,
      businessId: businessOne,
    });

    await assert.rejects(
      Supplier.create({
        name: "Supplier Two",
        phone: TEST_PHONE,
        businessId: businessOne,
      }),
      (error) => error.code === 11000,
    );
  });

  // Test 2: Allow same phone across different businesses
  it("should allow the same supplier phone in different businesses", async () => {
    const supplier = await Supplier.create({
      name: "Supplier Three",
      phone: TEST_PHONE,
      businessId: businessTwo,
    });

    assert.equal(supplier.phone, TEST_PHONE);

    assert.equal(supplier.businessId.toString(), businessTwo.toString());
  });
});
