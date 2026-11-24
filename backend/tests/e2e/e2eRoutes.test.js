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
  const STAFF_EMAIL_A = "e2e-staff-a@stockwise.test";
  const STAFF_EMAIL_DENIED = "e2e-staff-denied@stockwise.test";
  const SUPPLIER_PHONE_A = "9333333333";
  const SKU_A = "E2E-RICE-001";
  const SKU_EXPIRY = "E2E-MILK-001";

  let tokenA;
  let tokenB;
  let staffTokenA;
  let staffTokenAfterPasswordChange;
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
    await User.deleteMany({
      email: { $in: [OWNER_EMAIL_A, OWNER_EMAIL_B, STAFF_EMAIL_A, STAFF_EMAIL_DENIED] },
    });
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
    await User.deleteMany({
      email: { $in: [OWNER_EMAIL_A, OWNER_EMAIL_B, STAFF_EMAIL_A, STAFF_EMAIL_DENIED] },
    });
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
      assert.equal(res.body.data.user.businessName, "E2E Store A");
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
      assert.equal(res.body.data.user.businessName, "E2E Store B");
      assert.ok(tokenB);
    });

    it("GET /api/v1/users/me should return the authenticated user's business name", async () => {
      const res = await request(app)
        .get("/api/v1/users/me")
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.businessName, "E2E Store A");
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
  // Owner-managed staff accounts
  // -------------------------------------------------------------
  describe("Owner-managed Staff APIs", () => {
    it("should allow an owner to create a staff account without returning its password", async () => {
      const res = await request(app)
        .post("/api/v1/users/staff")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({
          name: "E2E Staff A",
          email: STAFF_EMAIL_A,
          password: "StaffPassword123!",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.role, "staff");
      assert.equal(res.body.data.email, STAFF_EMAIL_A);
      assert.equal("password" in res.body.data, false);
    });

    it("should list only staff belonging to the owner's business", async () => {
      const [resA, resB] = await Promise.all([
        request(app)
          .get("/api/v1/users/staff")
          .set("Authorization", `Bearer ${tokenA}`),
        request(app)
          .get("/api/v1/users/staff")
          .set("Authorization", `Bearer ${tokenB}`),
      ]);

      assert.equal(resA.status, 200);
      assert.equal(resA.body.count, 1);
      assert.equal(resA.body.data[0].email, STAFF_EMAIL_A);
      assert.equal("password" in resA.body.data[0], false);
      assert.equal(resB.status, 200);
      assert.equal(resB.body.count, 0);
    });

    it("should allow a created staff account to log in", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: STAFF_EMAIL_A, password: "StaffPassword123!" });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.user.role, "staff");
      assert.equal(res.body.data.user.businessName, "E2E Store A");
      staffTokenA = res.body.data.accessToken;
      assert.ok(staffTokenA);
    });

    it("should forbid staff from listing or creating staff accounts", async () => {
      const [listRes, createRes, removeRes] = await Promise.all([
        request(app)
          .get("/api/v1/users/staff")
          .set("Authorization", `Bearer ${staffTokenA}`),
        request(app)
          .post("/api/v1/users/staff")
          .set("Authorization", `Bearer ${staffTokenA}`)
          .send({
            name: "Denied Staff",
            email: STAFF_EMAIL_DENIED,
            password: "StaffPassword123!",
          }),
        request(app)
          .delete(`/api/v1/users/staff/${new mongoose.Types.ObjectId()}`)
          .set("Authorization", `Bearer ${staffTokenA}`),
      ]);

      assert.equal(listRes.status, 403);
      assert.equal(createRes.status, 403);
      assert.equal(removeRes.status, 403);
      assert.equal(await User.exists({ email: STAFF_EMAIL_DENIED }), null);
    });

    it("should reject invalid staff account data", async () => {
      const res = await request(app)
        .post("/api/v1/users/staff")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ name: "", email: "invalid", password: "short" });

      assert.equal(res.status, 400);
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

    it("should forbid staff from creating, updating, or deleting categories", async () => {
      const [createRes, updateRes, deleteRes] = await Promise.all([
        request(app)
          .post("/api/v1/categories")
          .set("Authorization", `Bearer ${staffTokenA}`)
          .send({ name: "Staff Category" }),
        request(app)
          .patch(`/api/v1/categories/${createdCategoryId}`)
          .set("Authorization", `Bearer ${staffTokenA}`)
          .send({ description: "Staff cannot change this" }),
        request(app)
          .delete(`/api/v1/categories/${createdCategoryId}`)
          .set("Authorization", `Bearer ${staffTokenA}`),
      ]);

      assert.equal(createRes.status, 403);
      assert.equal(updateRes.status, 403);
      assert.equal(deleteRes.status, 403);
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

    it("should forbid staff from creating, updating, or deleting suppliers", async () => {
      const [createRes, updateRes, deleteRes] = await Promise.all([
        request(app)
          .post("/api/v1/suppliers")
          .set("Authorization", `Bearer ${staffTokenA}`)
          .send({ name: "Staff Supplier", phone: "9444444444" }),
        request(app)
          .patch(`/api/v1/suppliers/${createdSupplierId}`)
          .set("Authorization", `Bearer ${staffTokenA}`)
          .send({ address: "Staff cannot change this" }),
        request(app)
          .delete(`/api/v1/suppliers/${createdSupplierId}`)
          .set("Authorization", `Bearer ${staffTokenA}`),
      ]);

      assert.equal(createRes.status, 403);
      assert.equal(updateRes.status, 403);
      assert.equal(deleteRes.status, 403);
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

    it("should forbid staff from creating, updating, or deleting products", async () => {
      const [createRes, updateRes, deleteRes] = await Promise.all([
        request(app)
          .post("/api/v1/products")
          .set("Authorization", `Bearer ${staffTokenA}`)
          .send({
            name: "Staff Product",
            sku: "E2E-STAFF-DENIED",
            categoryId: createdCategoryId,
            unit: "kg",
          }),
        request(app)
          .patch(`/api/v1/products/${createdProductId}`)
          .set("Authorization", `Bearer ${staffTokenA}`)
          .send({ reorderLevel: 999 }),
        request(app)
          .delete(`/api/v1/products/${createdProductId}`)
          .set("Authorization", `Bearer ${staffTokenA}`),
      ]);

      assert.equal(createRes.status, 403);
      assert.equal(updateRes.status, 403);
      assert.equal(deleteRes.status, 403);
      assert.equal(await Product.exists({ sku: "E2E-STAFF-DENIED" }), null);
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
  // 11. Staff Inventory and Account Security APIs
  // -------------------------------------------------------------
  describe("11. Staff Inventory and Password APIs", () => {
    it("should allow staff to read inventory and perform stock-in", async () => {
      const [productsRes, historyRes] = await Promise.all([
        request(app)
          .get("/api/v1/products")
          .set("Authorization", `Bearer ${staffTokenA}`),
        request(app)
          .get("/api/v1/stock/history")
          .set("Authorization", `Bearer ${staffTokenA}`),
      ]);

      assert.equal(productsRes.status, 200);
      assert.equal(historyRes.status, 200);

      const stockInRes = await request(app)
        .post("/api/v1/stock/in")
        .set("Authorization", `Bearer ${staffTokenA}`)
        .send({
          productId: createdProductId,
          batchNumber: "E2E-STAFF-BATCH-001",
          quantity: 2,
          unitCost: 40,
          reason: "E2E staff stock receipt",
        });

      assert.equal(stockInRes.status, 201);
      const staffUser = await User.findOne({ email: STAFF_EMAIL_A });
      assert.equal(stockInRes.body.data.movement.type, "stock_in");
      assert.equal(
        stockInRes.body.data.movement.performedBy.toString(),
        staffUser._id.toString(),
      );

      const stockOutRes = await request(app)
        .post("/api/v1/stock/out")
        .set("Authorization", `Bearer ${staffTokenA}`)
        .send({
          productId: createdProductId,
          quantity: 1,
          reason: "E2E staff stock issue",
        });

      assert.equal(stockOutRes.status, 200);
      assert.equal(stockOutRes.body.data.movement.type, "stock_out");
      assert.equal(
        stockOutRes.body.data.movement.performedBy.toString(),
        staffUser._id.toString(),
      );

      const adjustmentRes = await request(app)
        .post("/api/v1/stock/adjustment")
        .set("Authorization", `Bearer ${staffTokenA}`)
        .send({
          productId: createdProductId,
          batchId: stockInRes.body.data.batch._id,
          quantity: 1,
          direction: "increase",
          reason: "E2E staff stock count",
        });

      assert.equal(adjustmentRes.status, 200);
      assert.equal(adjustmentRes.body.data.type, "adjustment");
      assert.equal(
        adjustmentRes.body.data.performedBy.toString(),
        staffUser._id.toString(),
      );
    });

    it("should reject an incorrect current password and allow staff to change their own password", async () => {
      const incorrectPasswordRes = await request(app)
        .patch("/api/v1/users/me/password")
        .set("Authorization", `Bearer ${staffTokenA}`)
        .send({ currentPassword: "WrongCurrentPassword!", newPassword: "StaffPassword456!" });

      assert.equal(incorrectPasswordRes.status, 401);

      const changePasswordRes = await request(app)
        .patch("/api/v1/users/me/password")
        .set("Authorization", `Bearer ${staffTokenA}`)
        .send({ currentPassword: "StaffPassword123!", newPassword: "StaffPassword456!" });

      assert.equal(changePasswordRes.status, 200);

      const oldPasswordLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: STAFF_EMAIL_A, password: "StaffPassword123!" });
      const newPasswordLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: STAFF_EMAIL_A, password: "StaffPassword456!" });

      assert.equal(oldPasswordLogin.status, 401);
      assert.equal(newPasswordLogin.status, 200);
      staffTokenAfterPasswordChange = newPasswordLogin.body.data.accessToken;
    });

    it("should allow an owner to change their own password", async () => {
      const changePasswordRes = await request(app)
        .patch("/api/v1/users/me/password")
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ currentPassword: "Password123!", newPassword: "OwnerPassword456!" });

      assert.equal(changePasswordRes.status, 200);

      const oldPasswordLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: OWNER_EMAIL_A, password: "Password123!" });
      const newPasswordLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: OWNER_EMAIL_A, password: "OwnerPassword456!" });

      assert.equal(oldPasswordLogin.status, 401);
      assert.equal(newPasswordLogin.status, 200);
      tokenA = newPasswordLogin.body.data.accessToken;
      cookieA = newPasswordLogin.headers["set-cookie"].find((cookie) =>
        cookie.startsWith("refreshToken="),
      );
    });

    it("should let an owner deactivate and reactivate staff with safe session handling", async () => {
      const staffUser = await User.findOne({ email: STAFF_EMAIL_A });
      const crossBusinessRemoval = await request(app)
        .delete(`/api/v1/users/staff/${staffUser._id}`)
        .set("Authorization", `Bearer ${tokenB}`);
      assert.equal(crossBusinessRemoval.status, 404);

      const res = await request(app)
        .delete(`/api/v1/users/staff/${staffUser._id}`)
        .set("Authorization", `Bearer ${tokenA}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.email, STAFF_EMAIL_A);

      const deactivatedUser = await User.findById(staffUser._id);
      assert.equal(deactivatedUser.isActive, false);

      const remainingStaff = await request(app)
        .get("/api/v1/users/staff")
        .set("Authorization", `Bearer ${tokenA}`);
      assert.equal(remainingStaff.body.count, 1);
      assert.equal(remainingStaff.body.data[0].isActive, false);

      const oldAccessTokenResponse = await request(app)
        .get("/api/v1/products")
        .set("Authorization", `Bearer ${staffTokenAfterPasswordChange}`);
      assert.equal(oldAccessTokenResponse.status, 401);

      const oldPasswordLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: STAFF_EMAIL_A, password: "StaffPassword456!" });
      assert.equal(oldPasswordLogin.status, 401);

      const activeSessions = await RefreshToken.countDocuments({
        userId: staffUser._id,
        revokedAt: null,
      });
      assert.equal(activeSessions, 0);

      const crossBusinessReactivation = await request(app)
        .patch(`/api/v1/users/staff/${staffUser._id}/reactivate`)
        .set("Authorization", `Bearer ${tokenB}`)
        .send({ temporaryPassword: "NotOwner789!" });
      assert.equal(crossBusinessReactivation.status, 404);

      const samePasswordReactivation = await request(app)
        .patch(`/api/v1/users/staff/${staffUser._id}/reactivate`)
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ temporaryPassword: "StaffPassword456!" });
      assert.equal(samePasswordReactivation.status, 400);

      const reactivateRes = await request(app)
        .patch(`/api/v1/users/staff/${staffUser._id}/reactivate`)
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ temporaryPassword: "StaffReactivated789!" });

      assert.equal(reactivateRes.status, 200);
      assert.equal(reactivateRes.body.data.isActive, true);

      const oldPasswordAfterReactivation = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: STAFF_EMAIL_A, password: "StaffPassword456!" });
      const temporaryPasswordLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: STAFF_EMAIL_A, password: "StaffReactivated789!" });

      assert.equal(oldPasswordAfterReactivation.status, 401);
      assert.equal(temporaryPasswordLogin.status, 200);

      const staleTokenAfterReactivation = await request(app)
        .get("/api/v1/products")
        .set("Authorization", `Bearer ${staffTokenAfterPasswordChange}`);
      assert.equal(staleTokenAfterReactivation.status, 401);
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
