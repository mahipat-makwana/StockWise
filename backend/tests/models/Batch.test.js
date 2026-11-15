import { describe, it } from "node:test";
import assert from "node:assert/strict";
import Batch from "../../src/models/Batch.js";

describe("Batch Model Tests", () => {
  // Test 1: Valid batch data
  it("should accept valid batch data", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      supplierId: "691234567890123456789013",
      businessId: "691234567890123456789014",
      batchNumber: "BATCH001",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: 50,
      expiryDate: new Date("2027-12-31"),
    });

    await assert.doesNotReject(async () => {
      await batch.validate();
    });
  });

  // Test 2: Missing productId
  it("should reject a batch when productId is missing", async () => {
    const batch = new Batch({
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: 50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 3: Missing businessId
  it("should reject a batch when businessId is missing", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: 50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 4: Missing quantityReceived
  it("should reject a batch when quantityReceived is missing", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      remainingQty: 80,
      unitCost: 50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 5: Missing remainingQty
  it("should reject a batch when remainingQty is missing", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      unitCost: 50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 6: Missing unitCost
  it("should reject a batch when unitCost is missing", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 80,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 7: Negative quantityReceived
  it("should reject a negative quantityReceived", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: -100,
      remainingQty: 0,
      unitCost: 50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 8: Negative remainingQty
  it("should reject a negative remainingQty", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: -10,
      unitCost: 50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 9: Negative unitCost
  it("should reject a negative unitCost", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: -50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 10: Remaining quantity greater than received quantity
  it("should reject remainingQty greater than quantityReceived", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 150,
      unitCost: 50,
    });

    await assert.rejects(async () => {
      await batch.validate();
    });
  });

  // Test 11: Remaining quantity equal to received quantity
  it("should accept remainingQty equal to quantityReceived", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 100,
      unitCost: 50,
    });

    await assert.doesNotReject(async () => {
      await batch.validate();
    });
  });

  // Test 12: Zero remaining quantity
  it("should accept zero remainingQty", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 0,
      unitCost: 50,
    });

    await assert.doesNotReject(async () => {
      await batch.validate();
    });
  });

  // Test 13: Default receivedAt
  it("should assign the current date as receivedAt by default", () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: 50,
    });

    assert.ok(batch.receivedAt instanceof Date);
  });

  // Test 14: Optional supplierId
  it("should accept a batch without supplierId", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: 50,
    });

    await assert.doesNotReject(async () => {
      await batch.validate();
    });
  });

  // Test 15: Optional batchNumber
  it("should accept a batch without batchNumber", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: 50,
    });

    await assert.doesNotReject(async () => {
      await batch.validate();
    });
  });

  // Test 16: Optional expiryDate
  it("should accept a batch without expiryDate", async () => {
    const batch = new Batch({
      productId: "691234567890123456789012",
      businessId: "691234567890123456789014",
      quantityReceived: 100,
      remainingQty: 80,
      unitCost: 50,
    });

    await assert.doesNotReject(async () => {
      await batch.validate();
    });
  });
});
