import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import "dotenv/config";

import app from "../../src/app.js";
import testDatabaseConnection from "../../src/config/testDb.js";

import Business from "../../src/models/Business.js";
import User from "../../src/models/User.js";
import Category from "../../src/models/Category.js";
import Supplier from "../../src/models/Supplier.js";
import Product from "../../src/models/Product.js";
import Batch from "../../src/models/Batch.js";
import StockMovement from "../../src/models/StockMovement.js";
import Alert from "../../src/models/Alert.js";
import RefreshToken from "../../src/models/RefreshToken.js";

describe("E2E HTTP Route Suite", () => {
  const BIZ_PHONE_A = "9111111111";
  const BIZ_PHONE_B = "9222222222";
  const OWNER_EMAIL_A = "e2e-owner-a@stockwise.test";
  const OWNER_EMAIL_B = "e2e-owner-b@stockwise.test";
  const SUPPLIER_PHONE_A = "9333333333";
  const SKU_A = "E2E-RICE-001";
  const SKU_EXPIRY = "E2E-MILK-001";

  let tokenA;
  let tokenB;
  let cookieA;
  let businessIdA;

  let createdCategoryId;
  let createdSupplierId;
  let createdProductId;
  let expiryProductId;
  let createdBatchId;
  let createdAlertId;

  before(async () => {
    await testDatabaseConnection();

    // Clean up test records
    await StockMovement.deleteMany({ reason: /E2E/ });
    await Alert.deleteMany({});
    await Batch.deleteMany({ batchNumber: /E2E/ });
    await Product.deleteMany({ sku: { $in: [SKU_A, SKU_EXPIRY] } });
    await Supplier.deleteMany({ phone: SUPPLIER_PHONE_A });
    await Category.deleteMany({ name: /e2e/i });
    await RefreshToken.deleteMany({});
    await User.deleteMany({ email: { $in: [OWNER_EMAIL_A, OWNER_EMAIL_B] } });
    await Business.deleteMany({ phone: { $in: [BIZ_PHONE_A, BIZ_PHONE_B] } });
  });

  after(async () => {
    await StockMovement.deleteMany({ reason: /E2E/ });
    await Alert.deleteMany({});
    await Batch.deleteMany({ batchNumber: /E2E/ });
    await Product.deleteMany({ sku: { $in: [SKU_A, SKU_EXPIRY] } });
    await Supplier.deleteMany({ phone: SUPPLIER_PHONE_A });
    await Category.deleteMany({ name: /e2e/i });
    await RefreshToken.deleteMany({});
    await User.deleteMany({ email: { $in: [OWNER_EMAIL_A, OWNER_EMAIL_B] } });
    await Business.deleteMany({ phone: { $in: [BIZ_PHONE_A, BIZ_PHONE_B] } });

    await mongoose.disconnect();
  });

  // -------------------------------------------------------------
  // 1. Health Endpoint
  // -------------------------------------------------------------
  describe("1. Health Endpoint", () => {
    it("GET /api/v1/health should return 200 OK", async () => {
      const res = await request(app).get("/api/v1/health");
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.match(res.body.message, /StockWise server is running/);
    });

    it("GET /api/v1/unknown-route should return 404", async () => {
      const res = await request(app).get("/api/v1/unknown-route");
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
    });
  });

  // -------------------------------------------------------------
  // 2. Authentication APIs
  // -------------------------------------------------------------
  describe("2. Authentication APIs", () => {
    it("POST /api/v1/auth/register should register Business A & Owner A", async () => {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          business: {
            name: "E2E Store A",
            email: "e2e-biz-a@stockwise.test",
            phone: BIZ_PHONE_A,
            address: "Mumbai, India",
          },
          owner: {
            name: "Owner A",
            email: OWNER_EMAIL_A,
            password: "Password123!",
          },
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.businessId);
      assert.ok(res.body.data.ownerId);
      businessIdA = res.body.data.businessId;
    });

    it("POST /api/v1/auth/register should register Business B & Owner B", async () => {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          business: {
            name: "E2E Store B",
            email: "e2e-biz-b@stockwise.test",
            phone: BIZ_PHONE_B,
            address: "Delhi, India",
          },
          owner: {
            name: "Owner B",
            email: OWNER_EMAIL_B,
            password: "Password123!",
          },
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
    });

    it("POST /api/v1/auth/login should log in Owner A and set refresh cookie", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: OWNER_EMAIL_A,
          password: "Password123!",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.accessToken);

      tokenA = res.body.data.accessToken;
      const cookies = res.headers["set-cookie"];
      assert.ok(cookies && cookies.length > 0);
      cookieA = cookies.find((c) => c.startsWith("refreshToken="));
      assert.ok(cookieA);
    });

    it("POST /api/v1/auth/login should log in Owner B", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: OWNER_EMAIL_B,
          password: "Password123!",
        });

      assert.equal(res.status, 200);
      tokenB = res.body.data.accessToken;
      assert.ok(tokenB);
    });

    it("POST /api/v1/auth/refresh should issue new access token using cookie", async () => {
      const res = await request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", [cookieA]);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.accessToken);
    });

    it("GET protected route without token should return 401", async () => {
      const res = await request(app).get("/api/v1/categories");
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });
  });

  // -------------------------------------------------------------
  // 3. Category APIs
  // -------------------------------------------------------------
  describe("3. Category APIs", () => {
    it("POST /api/v1/categories should create category", async () => {
      const res = await request(app)
        .post("/api/v1/categories")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          name: "E2E Grains",
          description: "All types of grains",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.name, "e2e grains");
      createdCategoryId = res.body.data._id;
    });

    it("GET /api/v1/categories should list categories for Business A", async () => {
      const res = await request(app)
        .get("/api/v1/categories")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.length >= 1);
    });

    it("GET /api/v1/categories/:id should get single category", async () => {
      const res = await request(app)
        .get(`/api/v1/categories/${createdCategoryId}`)
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.name, "e2e grains");
    });

    it("PATCH /api/v1/categories/:id should update category", async () => {
      const res = await request(app)
        .patch(`/api/v1/categories/${createdCategoryId}`)
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          description: "Updated description for grains",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.description, "Updated description for grains");
    });

    it("Tenant Isolation: User B cannot access User A's category", async () => {
      const res = await request(app)
        .get(`/api/v1/categories/${createdCategoryId}`)
        .set("Authorization", `Bearer ${tokenB}`);

      assert.equal(res.status, 404);
    });
  });

  // -------------------------------------------------------------
  // 4. Supplier APIs
  // -------------------------------------------------------------
  describe("4. Supplier APIs", () => {
    it("POST /api/v1/suppliers should create a supplier", async () => {
      const res = await request(app)
        .post("/api/v1/suppliers")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          name: "E2E Wholesalers",
          phone: SUPPLIER_PHONE_A,
          email: "e2e-supplier@test.com",
          address: "Grains Market",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      createdSupplierId = res.body.data._id;
    });

    it("GET /api/v1/suppliers should list suppliers", async () => {
      const res = await request(app)
        .get("/api/v1/suppliers")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.count, 1);
    });

    it("GET /api/v1/suppliers/:id should return details", async () => {
      const res = await request(app)
        .get(`/api/v1/suppliers/${createdSupplierId}`)
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.name, "E2E Wholesalers");
    });

    it("PATCH /api/v1/suppliers/:id should update details", async () => {
      const res = await request(app)
        .patch(`/api/v1/suppliers/${createdSupplierId}`)
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ address: "Updated Market, Mumbai" });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.address, "Updated Market, Mumbai");
    });
  });

  // -------------------------------------------------------------
  // 5. Product APIs
  // -------------------------------------------------------------
  describe("5. Product APIs", () => {
    it("POST /api/v1/products should create standard product", async () => {
      const res = await request(app)
        .post("/api/v1/products")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          name: "E2E Basmati Rice",
          sku: SKU_A,
          categoryId: createdCategoryId,
          unit: "kg",
          reorderLevel: 20,
          expiryTracking: false,
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.sku, SKU_A);
      createdProductId = res.body.data._id;
    });

    it("POST /api/v1/products should create expiry-tracked product", async () => {
      const res = await request(app)
        .post("/api/v1/products")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          name: "E2E Fresh Milk",
          sku: SKU_EXPIRY,
          categoryId: createdCategoryId,
          unit: "liter",
          reorderLevel: 10,
          expiryTracking: true,
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.expiryTracking, true);
      expiryProductId = res.body.data._id;
    });

    it("GET /api/v1/products should return list of products", async () => {
      const res = await request(app)
        .get("/api/v1/products")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.count, 2);
    });

    it("GET /api/v1/products/:id should return single product", async () => {
      const res = await request(app)
        .get(`/api/v1/products/${createdProductId}`)
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.name, "E2E Basmati Rice");
    });

    it("PATCH /api/v1/products/:id should update product", async () => {
      const res = await request(app)
        .patch(`/api/v1/products/${createdProductId}`)
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ reorderLevel: 25 });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.reorderLevel, 25);
    });
  });

  // -------------------------------------------------------------
  // 6. Stock & Batch APIs (Stock-In, Batch List/Get)
  // -------------------------------------------------------------
  describe("6. Stock & Batch Operations (Stock-In)", () => {
    it("POST /api/v1/stock/in should receive stock and create batch", async () => {
      const res = await request(app)
        .post("/api/v1/stock/in")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          productId: createdProductId,
          supplierId: createdSupplierId,
          batchNumber: "E2E-BATCH-001",
          quantity: 100,
          unitCost: 60,
          reason: "Initial E2E Receiving",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.batch);
      assert.ok(res.body.data.movement);
      createdBatchId = res.body.data.batch._id;
    });

    it("POST /api/v1/stock/in for expiry-tracked product requires expiryDate", async () => {
      const res = await request(app)
        .post("/api/v1/stock/in")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          productId: expiryProductId,
          batchNumber: "E2E-BATCH-002",
          quantity: 50,
          unitCost: 30,
          reason: "E2E Milk Receiving without expiry",
        });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /Expiry date is required/);
    });

    it("GET /api/v1/batches should return list of batches", async () => {
      const res = await request(app)
        .get("/api/v1/batches")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.count, 1);
      assert.equal(res.body.data[0].batchNumber, "E2E-BATCH-001");
    });

    it("GET /api/v1/batches/:id should return single batch", async () => {
      const res = await request(app)
        .get(`/api/v1/batches/${createdBatchId}`)
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.remainingQty, 100);
    });
  });

  // -------------------------------------------------------------
  // 7. Stock Operations (Stock-Out & Stock Adjustment)
  // -------------------------------------------------------------
  describe("7. Stock Operations (Stock-Out & Adjustment)", () => {
    it("POST /api/v1/stock/out should issue stock using FEFO", async () => {
      const res = await request(app)
        .post("/api/v1/stock/out")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          productId: createdProductId,
          quantity: 30,
          reason: "E2E Sales Order",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.movement.type, "stock_out");
      assert.equal(res.body.data.allocations[0].quantity, 30);
    });

    it("POST /api/v1/stock/out should reject when stock is insufficient", async () => {
      const res = await request(app)
        .post("/api/v1/stock/out")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          productId: createdProductId,
          quantity: 500,
          reason: "E2E Excess Order",
        });

      assert.equal(res.status, 409);
      assert.match(res.body.message, /Insufficient/);
    });

    it("POST /api/v1/stock/adjustment should adjust batch stock", async () => {
      const res = await request(app)
        .post("/api/v1/stock/adjustment")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          productId: createdProductId,
          batchId: createdBatchId,
          quantity: 10,
          direction: "increase",
          reason: "E2E Inventory Count Adjustment",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.type, "adjustment");
      assert.equal(res.body.data.adjustmentDirection, "increase");
    });

    it("GET /api/v1/stock/history should list stock movement history", async () => {
      const res = await request(app)
        .get("/api/v1/stock/history")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.count, 3); // stock_in (100), stock_out (30), adjustment (+10)
    });
  });

  // -------------------------------------------------------------
  // 8. Alerts APIs
  // -------------------------------------------------------------
  describe("8. Alerts APIs", () => {
    it("POST /api/v1/alerts/generate should generate inventory alerts", async () => {
      // Current available stock for rice is 80 (100 - 30 + 10).
      // Reorder level is 25, so no low stock alert yet.
      // Let's adjust stock down to 10 to trigger low stock.
      await request(app)
        .post("/api/v1/stock/adjustment")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          productId: createdProductId,
          batchId: createdBatchId,
          quantity: 70,
          direction: "decrease",
          reason: "E2E Spoilage Adjustment",
        });

      const res = await request(app)
        .post("/api/v1/alerts/generate")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.alerts.length >= 1);
      createdAlertId = res.body.data.alerts[0]._id;
    });

    it("GET /api/v1/alerts should list active alerts", async () => {
      const res = await request(app)
        .get("/api/v1/alerts?status=active")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.ok(res.body.count >= 1);
    });

    it("PATCH /api/v1/alerts/:id/resolve should mark alert as resolved", async () => {
      const res = await request(app)
        .patch(`/api/v1/alerts/${createdAlertId}/resolve`)
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, "resolved");
    });
  });

  // -------------------------------------------------------------
  // 9. Dashboard APIs
  // -------------------------------------------------------------
  describe("9. Dashboard APIs", () => {
    it("GET /api/v1/dashboard should return summary statistics", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.summary.totalProducts, 2);
      assert.equal(res.body.data.summary.totalCategories, 1);
      assert.equal(res.body.data.summary.totalSuppliers, 1);
      assert.ok(res.body.data.recentMovements.length > 0);
    });
  });

  // -------------------------------------------------------------
  // 10. Report APIs
  // -------------------------------------------------------------
  describe("10. Report APIs", () => {
    it("GET /api/v1/reports/stock-summary should return stock summary", async () => {
      const res = await request(app)
        .get("/api/v1/reports/stock-summary")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.totalProducts, 2);
      assert.equal(res.body.data.totalAvailableStock, 10);
    });

    it("GET /api/v1/reports/product-stock should return product stock breakdown", async () => {
      const res = await request(app)
        .get("/api/v1/reports/product-stock")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.count, 2);
    });

    it("GET /api/v1/reports/batch-inventory should return batch inventory report", async () => {
      const res = await request(app)
        .get("/api/v1/reports/batch-inventory")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.count, 1);
    });

    it("GET /api/v1/reports/expiry should return expiry report", async () => {
      const res = await request(app)
        .get("/api/v1/reports/expiry")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.ok(res.body.data.expiredBatches);
      assert.ok(res.body.data.nearExpiryBatches);
    });

    it("GET /api/v1/reports/stock-movements should return movement history report", async () => {
      const res = await request(app)
        .get("/api/v1/reports/stock-movements?type=stock_in")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.count, 1);
      assert.equal(res.body.data[0].type, "stock_in");
    });
  });

  // -------------------------------------------------------------
  // Logout Teardown
  // -------------------------------------------------------------
  describe("Logout Teardown", () => {
    it("POST /api/v1/auth/logout should revoke session and clear cookie", async () => {
      const res = await request(app)
        .post("/api/v1/auth/logout")
        .set("Cookie", [cookieA]);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
    });

    it("POST /api/v1/auth/refresh after logout should fail", async () => {
      const res = await request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", [cookieA]);

      assert.equal(res.status, 401);
    });
  });
});
