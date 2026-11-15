import { describe, it } from "node:test";
import assert from "node:assert/strict";
import StockMovement from "../../src/models/StockMovement.js";

describe("StockMovement Model Tests", () => {
  // Test 1: Valid stock-in movement
  it("should accept valid stock-in data", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_in",
      quantity: 100,
      reason: "New stock received",
    });

    await assert.doesNotReject(async () => {
      await movement.validate();
    });
  });

  // Test 2: Valid stock-out movement
  it("should accept valid stock-out data", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_out",
      quantity: 10,
      reason: "Product sold",
    });

    await assert.doesNotReject(async () => {
      await movement.validate();
    });
  });

  // Test 3: Valid adjustment increase
  it("should accept an adjustment with increase direction", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "adjustment",
      quantity: 5,
      reason: "Stock correction",
      adjustmentDirection: "increase",
    });

    await assert.doesNotReject(async () => {
      await movement.validate();
    });
  });

  // Test 4: Valid adjustment decrease
  it("should accept an adjustment with decrease direction", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "adjustment",
      quantity: 5,
      reason: "Damaged stock correction",
      adjustmentDirection: "decrease",
    });

    await assert.doesNotReject(async () => {
      await movement.validate();
    });
  });

  // Test 5: Missing businessId
  it("should reject movement when businessId is missing", async () => {
    const movement = new StockMovement({
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_in",
      quantity: 100,
      reason: "New stock received",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 6: Missing productId
  it("should reject movement when productId is missing", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      performedBy: "691234567890123456789014",
      type: "stock_in",
      quantity: 100,
      reason: "New stock received",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 7: Missing performedBy
  it("should reject movement when performedBy is missing", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      type: "stock_in",
      quantity: 100,
      reason: "New stock received",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 8: Missing type
  it("should reject movement when type is missing", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      quantity: 100,
      reason: "New stock received",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 9: Invalid movement type
  it("should reject an invalid movement type", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "purchase",
      quantity: 100,
      reason: "New stock received",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 10: Missing quantity
  it("should reject movement when quantity is missing", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_in",
      reason: "New stock received",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 11: Zero quantity
  it("should reject zero quantity", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_in",
      quantity: 0,
      reason: "New stock received",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 12: Negative quantity
  it("should reject negative quantity", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_out",
      quantity: -10,
      reason: "Product sold",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 13: Missing reason
  it("should reject movement when reason is missing", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_in",
      quantity: 100,
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 14: Adjustment without direction
  it("should reject adjustment when direction is missing", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "adjustment",
      quantity: 5,
      reason: "Stock correction",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 15: Invalid adjustment direction
  it("should reject an invalid adjustment direction", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "adjustment",
      quantity: 5,
      reason: "Stock correction",
      adjustmentDirection: "increase_stock",
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 16: Batch allocation with valid data
  it("should accept valid batch allocations", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_out",
      quantity: 10,
      reason: "Product sold",
      batchAllocations: [
        {
          batchId: "691234567890123456789015",
          quantity: 10,
        },
      ],
    });

    await assert.doesNotReject(async () => {
      await movement.validate();
    });
  });

  // Test 17: Invalid batch allocation quantity
  it("should reject zero quantity in batch allocation", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_out",
      quantity: 10,
      reason: "Product sold",
      batchAllocations: [
        {
          batchId: "691234567890123456789015",
          quantity: 0,
        },
      ],
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 18: Batch allocation without batchId
  it("should reject batch allocation when batchId is missing", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_out",
      quantity: 10,
      reason: "Product sold",
      batchAllocations: [
        {
          quantity: 10,
        },
      ],
    });

    await assert.rejects(async () => {
      await movement.validate();
    });
  });

  // Test 19: Batch allocations are optional
  it("should accept movement without batch allocations", async () => {
    const movement = new StockMovement({
      businessId: "691234567890123456789012",
      productId: "691234567890123456789013",
      performedBy: "691234567890123456789014",
      type: "stock_in",
      quantity: 100,
      reason: "New stock received",
    });

    await assert.doesNotReject(async () => {
      await movement.validate();
    });
  });
});
