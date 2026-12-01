import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import Business from "../src/models/Business.js";
import User from "../src/models/User.js";
import Warehouse from "../src/models/Warehouse.js";
import Category from "../src/models/Category.js";
import Supplier from "../src/models/Supplier.js";
import Product from "../src/models/Product.js";
import Batch from "../src/models/Batch.js";
import StockMovement from "../src/models/StockMovement.js";
import PurchaseOrder from "../src/models/PurchaseOrder.js";
import StockTransfer from "../src/models/StockTransfer.js";
import SupplierLedgerEntry from "../src/models/SupplierLedgerEntry.js";
import SupplierRating from "../src/models/SupplierRating.js";
import Alert from "../src/models/Alert.js";
import { appendAudit } from "../src/services/auditWriter.js";

const DEMO_BUSINESS_EMAIL = "demo-business@stockwise.local";
const DEMO_USERS = [
  { name: "Aarav Shah", email: "admin@demo.com", password: "admin123", role: "owner" },
  { name: "Ravi Patel", email: "manager1@demo.com", password: "manager123", role: "manager", warehouse: "AHM" },
  { name: "Neha Desai", email: "manager2@demo.com", password: "manager123", role: "manager", warehouse: "GND" },
  { name: "Kiran Mehta", email: "auditor@demo.com", password: "auditor123", role: "auditor" },
];

const dateInDays = days => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

async function createOne(Model, data, session) {
  const [document] = await Model.create([data], { session });
  return document;
}

async function seedDemoData() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seeding is disabled in production.");
  }
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI must point to the development/demo database.");

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const existing = await Business.findOne({ email: DEMO_BUSINESS_EMAIL }).lean();
    if (existing?.demoSeedVersion >= 1) {
      console.log("StockWise demo data is already seeded; no changes made.");
      return;
    }
    if (existing) throw new Error("A demo business exists without a completed seed marker. Inspect it before proceeding.");
    const emailCollision = await User.findOne({ email: { $in: DEMO_USERS.map(user => user.email) } }).lean();
    if (emailCollision) throw new Error(`Demo login email already exists: ${emailCollision.email}. No demo records were written.`);

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const business = await createOne(Business, {
          name: "StockWise Demo Distribution",
          email: DEMO_BUSINESS_EMAIL,
          phone: "9100000000",
          address: "Ahmedabad, Gujarat, India",
          demoSeedVersion: 0,
        }, session);

        const ahmedabad = await createOne(Warehouse, {
          businessId: business._id, code: "AHM", name: "Ahmedabad Central", address: "Ahmedabad, Gujarat",
        }, session);
        const gandhinagar = await createOne(Warehouse, {
          businessId: business._id, code: "GND", name: "Gandhinagar Branch", address: "Gandhinagar, Gujarat",
        }, session);
        const warehouseByCode = { AHM: ahmedabad, GND: gandhinagar };

        const usersByEmail = {};
        for (const seedUser of DEMO_USERS) {
          usersByEmail[seedUser.email] = await createOne(User, {
            name: seedUser.name,
            email: seedUser.email,
            password: await bcrypt.hash(seedUser.password, 12),
            businessId: business._id,
            role: seedUser.role,
            warehouseId: seedUser.warehouse ? warehouseByCode[seedUser.warehouse]._id : null,
          }, session);
        }
        const owner = usersByEmail["admin@demo.com"];
        const ahmedabadManager = usersByEmail["manager1@demo.com"];
        const gandhinagarManager = usersByEmail["manager2@demo.com"];

        const categories = {};
        for (const item of [
          ["groceries", "Staple foods and pantry goods"],
          ["dairy", "Chilled and short-life products"],
          ["healthcare", "Over-the-counter health products"],
        ]) {
          categories[item[0]] = await createOne(Category, { businessId: business._id, name: item[0], description: item[1] }, session);
        }

        const suppliers = {};
        for (const item of [
          { key: "staples", name: "Gujarat Staples Co.", email: "orders@gujarat-staples.example", phone: "9100000001", address: "Ahmedabad, Gujarat" },
          { key: "fresh", name: "FreshFarm Dairy", email: "supply@freshfarm.example", phone: "9100000002", address: "Anand, Gujarat" },
          { key: "health", name: "HealthPlus Distributors", email: "sales@healthplus.example", phone: "9100000003", address: "Vadodara, Gujarat" },
        ]) {
          suppliers[item.key] = await createOne(Supplier, { businessId: business._id, name: item.name, email: item.email, phone: item.phone, address: item.address }, session);
        }

        const products = {};
        for (const item of [
          { key: "rice", name: "Premium Basmati Rice 5kg", sku: "DEMO-RICE-5KG", categoryId: categories.groceries._id, unit: "bag", reorderLevel: 20, reorderQuantity: 50, unitCost: 420, supplier: suppliers.staples, expiryTracking: false },
          { key: "milk", name: "Fresh Milk 1L", sku: "DEMO-MILK-1L", categoryId: categories.dairy._id, unit: "bottle", reorderLevel: 15, reorderQuantity: 40, unitCost: 32, supplier: suppliers.fresh, expiryTracking: true },
          { key: "medicine", name: "Paracetamol 500mg (10 tablets)", sku: "DEMO-PARA-10", categoryId: categories.healthcare._id, unit: "strip", reorderLevel: 25, reorderQuantity: 60, unitCost: 18, supplier: suppliers.health, expiryTracking: true },
        ]) {
          products[item.key] = await createOne(Product, {
            businessId: business._id,
            name: item.name,
            sku: item.sku,
            description: `Demo record for ${item.name}`,
            categoryId: item.categoryId,
            unit: item.unit,
            reorderLevel: item.reorderLevel,
            reorderQuantity: item.reorderQuantity,
            unitCost: item.unitCost,
            preferredSupplierId: item.supplier._id,
            expiryTracking: item.expiryTracking,
          }, session);
        }

        const receivedPO = await createOne(PurchaseOrder, {
          businessId: business._id,
          warehouseId: ahmedabad._id,
          supplierId: suppliers.staples._id,
          poNumber: "PO-DEMO-2026-001",
          status: "received",
          items: [{ productId: products.rice._id, quantityOrdered: 100, quantityReceived: 100, unitPrice: 420 }],
          expectedDate: dateInDays(-8),
          notes: "Completed demo order; includes a later branch transfer.",
          createdBy: owner._id,
          approvedBy: owner._id,
          receivedAt: dateInDays(-6),
        }, session);
        const receivedMilkPO = await createOne(PurchaseOrder, {
          businessId: business._id,
          warehouseId: ahmedabad._id,
          supplierId: suppliers.fresh._id,
          poNumber: "PO-DEMO-2026-005",
          status: "received",
          items: [{ productId: products.milk._id, quantityOrdered: 30, quantityReceived: 30, unitPrice: 32 }],
          expectedDate: dateInDays(-1),
          notes: "Completed demo dairy order with near-expiry stock.",
          createdBy: owner._id,
          approvedBy: owner._id,
          receivedAt: dateInDays(-1),
        }, session);
        const approvedPO = await createOne(PurchaseOrder, {
          businessId: business._id,
          warehouseId: gandhinagar._id,
          supplierId: suppliers.health._id,
          poNumber: "PO-DEMO-2026-002",
          status: "approved",
          items: [{ productId: products.medicine._id, quantityOrdered: 60, quantityReceived: 0, unitPrice: 18 }],
          expectedDate: dateInDays(5),
          notes: "Approved and awaiting delivery.",
          createdBy: gandhinagarManager._id,
          approvedBy: owner._id,
        }, session);
        const submittedPO = await createOne(PurchaseOrder, {
          businessId: business._id,
          warehouseId: ahmedabad._id,
          supplierId: suppliers.fresh._id,
          poNumber: "PO-DEMO-2026-003",
          status: "submitted",
          items: [{ productId: products.milk._id, quantityOrdered: 40, quantityReceived: 0, unitPrice: 32 }],
          expectedDate: dateInDays(2),
          notes: "Submitted for owner approval.",
          createdBy: ahmedabadManager._id,
        }, session);
        const draftPO = await createOne(PurchaseOrder, {
          businessId: business._id,
          warehouseId: gandhinagar._id,
          supplierId: suppliers.staples._id,
          poNumber: "PO-DEMO-2026-004",
          status: "draft",
          items: [{ productId: products.rice._id, quantityOrdered: 50, quantityReceived: 0, unitPrice: 420 }],
          expectedDate: dateInDays(7),
          notes: "Draft order for the low-stock branch.",
          createdBy: gandhinagarManager._id,
        }, session);

        const batches = {};
        batches.ahmRice = await createOne(Batch, {
          businessId: business._id, warehouseId: ahmedabad._id, productId: products.rice._id,
          supplierId: suppliers.staples._id, purchaseOrderId: receivedPO._id, batchNumber: "RICE-AHM-041",
          quantityReceived: 100, remainingQty: 95, unitCost: 420, receivedAt: dateInDays(-6),
        }, session);
        batches.transferRice = await createOne(Batch, {
          businessId: business._id, warehouseId: gandhinagar._id, productId: products.rice._id,
          supplierId: suppliers.staples._id, purchaseOrderId: receivedPO._id, batchNumber: "RICE-AHM-041",
          quantityReceived: 5, remainingQty: 5, unitCost: 420, receivedAt: dateInDays(-5),
        }, session);
        batches.gndRice = await createOne(Batch, {
          businessId: business._id, warehouseId: gandhinagar._id, productId: products.rice._id,
          supplierId: suppliers.staples._id, batchNumber: "RICE-GND-017",
          quantityReceived: 7, remainingQty: 7, unitCost: 405, receivedAt: dateInDays(-20),
        }, session);
        batches.ahmMilk = await createOne(Batch, {
          businessId: business._id, warehouseId: ahmedabad._id, productId: products.milk._id,
          supplierId: suppliers.fresh._id, purchaseOrderId: receivedMilkPO._id, batchNumber: "MILK-AHM-1201",
          quantityReceived: 30, remainingQty: 22, unitCost: 32, expiryDate: dateInDays(4), receivedAt: dateInDays(-1),
        }, session);
        batches.gndMilk = await createOne(Batch, {
          businessId: business._id, warehouseId: gandhinagar._id, productId: products.milk._id,
          supplierId: suppliers.fresh._id, batchNumber: "MILK-GND-1120",
          quantityReceived: 12, remainingQty: 7, unitCost: 31, expiryDate: dateInDays(-3), receivedAt: dateInDays(-12),
        }, session);
        batches.ahmMedicine = await createOne(Batch, {
          businessId: business._id, warehouseId: ahmedabad._id, productId: products.medicine._id,
          supplierId: suppliers.health._id, batchNumber: "PARA-AHM-0527",
          quantityReceived: 50, remainingQty: 46, unitCost: 18, expiryDate: dateInDays(240), receivedAt: dateInDays(-30),
        }, session);

        const movement = async (warehouse, product, actor, type, quantity, reason, batch, createdAt) => createOne(StockMovement, {
          businessId: business._id, warehouseId: warehouse._id, productId: product._id, performedBy: actor._id,
          type, ...(type === "adjustment" ? { adjustmentDirection: "decrease" } : {}),
          quantity, reason, batchAllocations: [{ batchId: batch._id, quantity }], created_at: createdAt,
        }, session);
        await movement(ahmedabad, products.rice, owner, "stock_in", 100, "Received PO-DEMO-2026-001", batches.ahmRice, dateInDays(-6));
        await movement(ahmedabad, products.rice, ahmedabadManager, "stock_out", 5, "Transferred to Gandhinagar", batches.ahmRice, dateInDays(-5));
        await movement(gandhinagar, products.rice, ahmedabadManager, "stock_in", 5, "Transfer from Ahmedabad", batches.transferRice, dateInDays(-5));
        await movement(ahmedabad, products.milk, owner, "stock_in", 30, "Demo dairy receipt", batches.ahmMilk, dateInDays(-1));
        await movement(ahmedabad, products.milk, ahmedabadManager, "stock_out", 8, "Store sale", batches.ahmMilk, dateInDays(0));
        await movement(ahmedabad, products.medicine, owner, "adjustment", 4, "Cycle count correction", batches.ahmMedicine, dateInDays(-2));

        const transfer = await createOne(StockTransfer, {
          businessId: business._id,
          fromWarehouseId: ahmedabad._id,
          toWarehouseId: gandhinagar._id,
          productId: products.rice._id,
          sourceBatchId: batches.ahmRice._id,
          destinationBatchId: batches.transferRice._id,
          quantity: 5,
          note: "Rebalance stock between branches.",
          createdBy: ahmedabadManager._id,
          created_at: dateInDays(-5),
        }, session);

        await createOne(SupplierLedgerEntry, {
          businessId: business._id, supplierId: suppliers.staples._id, purchaseOrderId: receivedPO._id,
          type: "invoice", amount: 42000, note: "Invoice for PO-DEMO-2026-001", createdBy: owner._id,
        }, session);
        await createOne(SupplierLedgerEntry, {
          businessId: business._id, supplierId: suppliers.staples._id, purchaseOrderId: receivedPO._id,
          type: "payment", amount: -15000, note: "Part payment", createdBy: owner._id,
        }, session);
        await createOne(SupplierLedgerEntry, {
          businessId: business._id, supplierId: suppliers.fresh._id, purchaseOrderId: receivedMilkPO._id,
          type: "invoice", amount: 960, note: "Invoice for PO-DEMO-2026-005", createdBy: owner._id,
        }, session);
        await createOne(SupplierRating, {
          businessId: business._id, supplierId: suppliers.staples._id, purchaseOrderId: receivedPO._id,
          rating: 5, comment: "Complete delivery arrived on time.", ratedBy: owner._id,
        }, session);
        await createOne(SupplierRating, {
          businessId: business._id, supplierId: suppliers.fresh._id, purchaseOrderId: receivedMilkPO._id,
          rating: 4, comment: "Good quality; check remaining shelf life at receipt.", ratedBy: owner._id,
        }, session);

        await createOne(Alert, {
          businessId: business._id, warehouseId: gandhinagar._id, productId: products.rice._id,
          alertKey: `low_stock:${gandhinagar._id}:${products.rice._id}`, type: "low_stock",
          message: "Premium Basmati Rice 5kg is below its reorder level at Gandhinagar Branch.", status: "active",
        }, session);
        await createOne(Alert, {
          businessId: business._id, warehouseId: ahmedabad._id, productId: products.milk._id,
          batchId: batches.ahmMilk._id, alertKey: `near_expiry:${ahmedabad._id}:${batches.ahmMilk._id}`,
          type: "near_expiry", message: "Fresh Milk 1L has a batch nearing expiry at Ahmedabad Central.", status: "active",
        }, session);
        await createOne(Alert, {
          businessId: business._id, warehouseId: gandhinagar._id, productId: products.milk._id,
          batchId: batches.gndMilk._id, alertKey: `expired_stock:${gandhinagar._id}:${batches.gndMilk._id}`,
          type: "expired_stock", message: "Fresh Milk 1L has expired units at Gandhinagar Branch.", status: "active",
        }, session);

        await appendAudit({ businessId: business._id, actorId: owner._id, action: "DEMO_PO_RECEIVED", warehouseId: ahmedabad._id, entityType: "PurchaseOrder", entityId: receivedPO._id, after: { status: receivedPO.status, amount: 42000 }, reason: "Seeded demo receipt", session });
        await appendAudit({ businessId: business._id, actorId: owner._id, action: "DEMO_PO_RECEIVED", warehouseId: ahmedabad._id, entityType: "PurchaseOrder", entityId: receivedMilkPO._id, after: { status: receivedMilkPO.status, amount: 960 }, reason: "Seeded demo receipt", session });
        await appendAudit({ businessId: business._id, actorId: ahmedabadManager._id, action: "DEMO_TRANSFER", warehouseId: ahmedabad._id, entityType: "StockTransfer", entityId: transfer._id, before: { quantity: 100 }, after: { quantity: 95 }, reason: "Demo inter-branch transfer", session });
        await appendAudit({ businessId: business._id, actorId: owner._id, action: "DEMO_PO_APPROVED", warehouseId: gandhinagar._id, entityType: "PurchaseOrder", entityId: approvedPO._id, after: { status: approvedPO.status }, session });
        await appendAudit({ businessId: business._id, actorId: ahmedabadManager._id, action: "DEMO_PO_SUBMITTED", warehouseId: ahmedabad._id, entityType: "PurchaseOrder", entityId: submittedPO._id, after: { status: submittedPO.status }, session });
        await appendAudit({ businessId: business._id, actorId: gandhinagarManager._id, action: "DEMO_PO_DRAFTED", warehouseId: gandhinagar._id, entityType: "PurchaseOrder", entityId: draftPO._id, after: { status: draftPO.status }, session });

        business.demoSeedVersion = 1;
        await business.save({ session });
      });
    } finally {
      await session.endSession();
    }

    console.log("Seeded StockWise demo business, users, branches, inventory, POs, supplier activity, alerts, and audit history.");
    for (const user of DEMO_USERS) console.log(`${user.role}: ${user.email} / ${user.password}`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoData().catch(error => {
  console.error(`Demo seed failed: ${error.message}`);
  process.exitCode = 1;
});
