import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Supplier from "../../src/models/Supplier.js";

describe("Supplier Model Tests", () => {
  // Test 1: Valid supplier data
  it("should accept valid supplier data", async () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      email: "abc@example.com",
      phone: "9876543210",
      address: "Ahmedabad, Gujarat",
      businessId: "691234567890123456789012",
    });

    await assert.doesNotReject(async () => {
      await supplier.validate();
    });
  });

  // Test 2: Missing name
  it("should reject a supplier when name is missing", async () => {
    const supplier = new Supplier({
      phone: "9876543210",
      businessId: "691234567890123456789012",
    });

    await assert.rejects(async () => {
      await supplier.validate();
    });
  });

  // Test 3: Missing phone
  it("should reject a supplier when phone is missing", async () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      businessId: "691234567890123456789012",
    });

    await assert.rejects(async () => {
      await supplier.validate();
    });
  });

  // Test 4: Missing businessId
  it("should reject a supplier when businessId is missing", async () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      phone: "9876543210",
    });

    await assert.rejects(async () => {
      await supplier.validate();
    });
  });

  // Test 5: Invalid phone number
  it("should reject an invalid phone number", async () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      phone: "12345",
      businessId: "691234567890123456789012",
    });

    await assert.rejects(async () => {
      await supplier.validate();
    });
  });

  // Test 6: Optional email
  it("should accept a supplier without email", async () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      phone: "9876543210",
      businessId: "691234567890123456789012",
    });

    await assert.doesNotReject(async () => {
      await supplier.validate();
    });
  });

  // Test 7: Optional address
  it("should accept a supplier without address", async () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      phone: "9876543210",
      businessId: "691234567890123456789012",
    });

    await assert.doesNotReject(async () => {
      await supplier.validate();
    });
  });

  // Test 8: Email lowercase normalization
  it("should convert email to lowercase", () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      email: "ABC@EXAMPLE.COM",
      phone: "9876543210",
      businessId: "691234567890123456789012",
    });

    assert.equal(supplier.email, "abc@example.com");
  });

  // Test 9: Trim supplier name
  it("should remove extra spaces from supplier name", () => {
    const supplier = new Supplier({
      name: "  ABC Suppliers  ",
      phone: "9876543210",
      businessId: "691234567890123456789012",
    });

    assert.equal(supplier.name, "ABC Suppliers");
  });

  // Test 10: Trim address
  it("should remove extra spaces from address", () => {
    const supplier = new Supplier({
      name: "ABC Suppliers",
      phone: "9876543210",
      address: "  Ahmedabad, Gujarat  ",
      businessId: "691234567890123456789012",
    });

    assert.equal(supplier.address, "Ahmedabad, Gujarat");
  });
});
