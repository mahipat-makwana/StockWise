import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Business from "../../src/models/Business.js";

describe("Business Model Tests", () => {
  it("should accept valid business data", async () => {
    const business = new Business({
      name: "ABC Grocery",
      email: "abc@example.com",
      phone: "9876543210",
      address: "Ahmedabad, Gujarat",
    });

    await assert.doesNotReject(async () => {
      await business.validate();
    });
  });

  it("should reject an invalid phone number", async () => {
    const business = new Business({
      name: "ABC Grocery",
      email: "abc@example.com",
      phone: "12345",
      address: "Ahmedabad",
    });

    await assert.rejects(async () => {
      await business.validate();
    });
  });

  it("should reject a business when name is missing", async () => {
    const business = new Business({
      email: "abc@example.com",
      phone: "9876543210",
      address: "Ahmedabad, Gujarat",
    });

    await assert.rejects(async () => {
      await business.validate();
    });
  });

  it("should reject a business when email is missing", async () => {
    const business = new Business({
      name: "abc def",
      phone: "9876543210",
      address: "Ahmedabad, Gujarat",
    });

    await assert.rejects(async () => {
      await business.validate();
    });
  });

  it("should reject a business when phone is missing", async () => {
    const business = new Business({
      name: "abc def",
      email: "abc@example.com",
      address: "Ahmedabad, Gujarat",
    });

    await assert.rejects(async () => {
      await business.validate();
    });
  });

  it("should reject a business when address is missing", async () => {
    const business = new Business({
      name: "abc def",
      email: "abc@example.com",
      phone: "9876543210",
    });

    await assert.rejects(async () => {
      await business.validate();
    });
  });
});
