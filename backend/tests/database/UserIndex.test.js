import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import User from "../../src/models/User.js";
import testDatabaseConnection from "../../src/config/testDb.js";

const TEST_EMAIL = "index-test@example.com";

describe("User Database Index Tests", () => {
  before(async () => {
    await testDatabaseConnection();

    await User.init();

    await User.deleteMany({ email: TEST_EMAIL });
  });

  after(async () => {
    await User.deleteMany({ email: TEST_EMAIL });
    await mongoose.disconnect();
  });

  it("should reject duplicate user email addresses", async () => {
    const businessId = new mongoose.Types.ObjectId();

    await User.create({
      name: "User One",
      email: TEST_EMAIL,
      password: "testpassword123",
      businessId,
      role: "owner",
    });

    await assert.rejects(
      User.create({
        name: "User Two",
        email: TEST_EMAIL,
        password: "testpassword456",
        businessId,
        role: "staff",
      }),
      (error) => error.code === 11000,
    );
  });
});
