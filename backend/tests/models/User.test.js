import { describe, it } from "node:test";
import assert from "node:assert/strict";
import User from "../../src/models/User.js";

describe("User Model Tests", () => {
  // Test 1: Valid user data
  it("should accept valid user data", async () => {
    const user = new User({
      name: "Rahul Sharma",
      email: "rahul@example.com",
      password: "password123",
      businessId: "691234567890123456789012",
      role: "owner",
    });

    await assert.doesNotReject(async () => {
      await user.validate();
    });
  });

  // Test 2: Invalid email
  it("should reject an invalid email", async () => {
    const user = new User({
      name: "Rahul Sharma",
      email: "invalid-email",
      password: "password123",
      businessId: "691234567890123456789012",
      role: "owner",
    });

    await assert.rejects(async () => {
      await user.validate();
    });
  });

  // Test 3: Missing name
  it("should reject a user when name is missing", async () => {
    const user = new User({
      email: "rahul@example.com",
      password: "password123",
      businessId: "691234567890123456789012",
      role: "owner",
    });

    await assert.rejects(async () => {
      await user.validate();
    });
  });

  // Test 4: Missing email
  it("should reject a user when email is missing", async () => {
    const user = new User({
      name: "Rahul Sharma",
      password: "password123",
      businessId: "691234567890123456789012",
      role: "owner",
    });

    await assert.rejects(async () => {
      await user.validate();
    });
  });

  // Test 5: Missing password
  it("should reject a user when password is missing", async () => {
    const user = new User({
      name: "Rahul Sharma",
      email: "rahul@example.com",
      businessId: "691234567890123456789012",
      role: "owner",
    });

    await assert.rejects(async () => {
      await user.validate();
    });
  });

  // Test 6: Missing businessId
  it("should reject a user when businessId is missing", async () => {
    const user = new User({
      name: "Rahul Sharma",
      email: "rahul@example.com",
      password: "password123",
      role: "owner",
    });

    await assert.rejects(async () => {
      await user.validate();
    });
  });

  // Test 7: Invalid role
  it("should reject an invalid role", async () => {
    const user = new User({
      name: "Rahul Sharma",
      email: "rahul@example.com",
      password: "password123",
      businessId: "691234567890123456789012",
      role: "manager",
    });

    await assert.rejects(async () => {
      await user.validate();
    });
  });

  // Test 8: Default role
  it("should assign staff as the default role", async () => {
    const user = new User({
      name: "Rahul Sharma",
      email: "rahul@example.com",
      password: "password123",
      businessId: "691234567890123456789012",
    });

    assert.equal(user.role, "staff");

    await assert.doesNotReject(async () => {
      await user.validate();
    });
  });

  // Test 9: Email lowercase normalization
  it("should convert email to lowercase", () => {
    const user = new User({
      name: "Rahul Sharma",
      email: "RAHUL@EXAMPLE.COM",
      password: "password123",
      businessId: "691234567890123456789012",
      role: "owner",
    });

    assert.equal(user.email, "rahul@example.com");
  });

  // Test 10: Trim name
  it("should remove extra spaces from name", () => {
    const user = new User({
      name: "  Rahul Sharma  ",
      email: "rahul@example.com",
      password: "password123",
      businessId: "691234567890123456789012",
      role: "owner",
    });

    assert.equal(user.name, "Rahul Sharma");
  });
});
