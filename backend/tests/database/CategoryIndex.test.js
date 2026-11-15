import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

import Category from "../../src/models/Category.js";
import testDatabaseConnection from "../../src/config/testDb.js";

describe("Category Database Index Tests", () => {
  const businessOne = new mongoose.Types.ObjectId();
  const businessTwo = new mongoose.Types.ObjectId();
  const TEST_NAME = "Index Test Category";

  before(async () => {
    await testDatabaseConnection();
    await Category.init();

    await Category.deleteMany({
      name: TEST_NAME,
      businessId: { $in: [businessOne, businessTwo] },
    });
  });

  after(async () => {
    await Category.deleteMany({
      name: TEST_NAME,
      businessId: { $in: [businessOne, businessTwo] },
    });

    await mongoose.disconnect();
  });

  it("should reject duplicate category names within the same business", async () => {
    await Category.create({
      name: TEST_NAME,
      businessId: businessOne,
    });

    await assert.rejects(
      Category.create({
        name: TEST_NAME,
        businessId: businessOne,
      }),
      (error) => error.code === 11000,
    );
  });

  it("should allow the same category name in different businesses", async () => {
    const category = await Category.create({
      name: TEST_NAME,
      businessId: businessTwo,
    });

    assert.equal(category.name, TEST_NAME.toLowerCase());
    assert.equal(category.businessId.toString(), businessTwo.toString());
  });
});
