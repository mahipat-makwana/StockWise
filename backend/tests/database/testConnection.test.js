import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Test Database Connection", () => {
  before(async () => {
    await testDatabaseConnection();
  });

  after(async () => {
    await mongoose.disconnect();
  });

  it("should connect to the stockwise_test database", () => {
    assert.equal(mongoose.connection.readyState, 1);
    assert.equal(mongoose.connection.name, "stockwise_test");
  });
});
