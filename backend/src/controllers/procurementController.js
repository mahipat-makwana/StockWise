import mongoose from "mongoose";
import { createHash } from "crypto";
import Warehouse from "../models/Warehouse.js";
import Product from "../models/Product.js";
import Supplier from "../models/Supplier.js";
import Batch from "../models/Batch.js";
import StockMovement from "../models/StockMovement.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import SupplierLedgerEntry from "../models/SupplierLedgerEntry.js";
import SupplierRating from "../models/SupplierRating.js";
import StockTransfer from "../models/StockTransfer.js";
import AuditLog from "../models/AuditLog.js";
import { appendAudit } from "../services/auditWriter.js";
import { resolveWarehouse } from "../services/warehouseAccess.js";

const fail = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });
const scopedWarehouse = (user, id) => user.warehouseId || id;
const isOwner = user => user.role === "owner";

export async function listPurchaseOrders(req, res, next) {
  try {
    const filter = { businessId: req.user.businessId };
    const warehouseId = scopedWarehouse(req.user, req.query.warehouseId);
    const requestedWarehouse = warehouseId || req.user.activeWarehouseId;
    if (requestedWarehouse) filter.warehouseId = requestedWarehouse;
    const rows = await PurchaseOrder.find(filter).populate("supplierId", "name").populate("warehouseId", "name code").sort({ created_at: -1 }).lean();
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) { next(error); }
}

export async function createPurchaseOrder(req, res, next) {
  let session;
  try {
    const body = req.body || {};
    if (!Array.isArray(body.items) || !body.items.length) throw fail("At least one line item is required");
    session = await mongoose.startSession();
    let created;
    await session.withTransaction(async () => {
      const warehouseId = await resolveWarehouse(req.user.businessId, scopedWarehouse(req.user, body.warehouseId || req.user.activeWarehouseId), req.user, session);
      const supplier = await Supplier.findOne({ _id: body.supplierId, businessId: req.user.businessId }).session(session);
      if (!supplier) throw fail("Supplier not found", 404);
      const items = [];
      for (const item of body.items) {
        const product = await Product.findOne({ _id: item.productId, businessId: req.user.businessId }).session(session);
        if (!product) throw fail("One or more products do not belong to this business", 404);
        const quantityOrdered = Number(item.quantityOrdered);
        const unitPrice = Number(item.unitPrice);
        if (!Number.isInteger(quantityOrdered) || quantityOrdered < 1 || !Number.isFinite(unitPrice) || unitPrice < 0) throw fail("Order quantities and prices are invalid");
        items.push({ productId: product._id, quantityOrdered, quantityReceived: 0, unitPrice });
      }
      const poNumber = `PO-${new Date().toISOString().slice(0, 7).replace("-", "")}-${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`;
      [created] = await PurchaseOrder.create([{ businessId: req.user.businessId, warehouseId, supplierId: supplier._id, poNumber, items, expectedDate: body.expectedDate || undefined, notes: String(body.notes || "").trim(), createdBy: req.user.userId, status: "draft" }], { session });
      await appendAudit({ businessId: req.user.businessId, actorId: req.user.userId, action: "PO_CREATED", warehouseId, entityType: "PurchaseOrder", entityId: created._id, after: { poNumber, status: "draft" }, session, ipAddress: req.ip });
    });
    res.status(201).json({ success: true, data: created });
  } catch (error) { next(error); }
  finally { await session?.endSession(); }
}

export async function transitionPurchaseOrder(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const { id } = req.params;
    await session.withTransaction(async () => {
      const po = await PurchaseOrder.findOne({ _id: id, businessId: req.user.businessId }).session(session);
      if (!po) throw fail("Purchase order not found", 404);
      if (req.user.warehouseId && String(po.warehouseId) !== String(req.user.warehouseId)) throw fail("You can only access your assigned warehouse", 403);
      const action = req.path.split("/").filter(Boolean).at(-1);
      const previous = po.status;
      if (action === "submit" && ["draft"].includes(po.status) && ["owner", "manager", "staff"].includes(req.user.role)) po.status = "submitted";
      else if (action === "approve" && isOwner(req.user) && po.status === "submitted") { po.status = "approved"; po.approvedBy = req.user.userId; }
      else if (action === "cancel" && isOwner(req.user) && ["draft", "submitted", "approved"].includes(po.status)) po.status = "cancelled";
      else if (action === "receive" && ["approved", "partially_received"].includes(po.status) && ["owner", "manager"].includes(req.user.role)) {
        const receipts = req.body?.items;
        if (!Array.isArray(receipts) || !receipts.length) throw fail("Receipt lines are required");
        for (const receipt of receipts) {
          const line = po.items.id(receipt.itemId);
          const quantity = Number(receipt.quantity);
          if (!line || !Number.isInteger(quantity) || quantity < 1 || quantity > line.quantityOrdered - line.quantityReceived) throw fail("Receipt quantity exceeds the outstanding quantity");
          const product = await Product.findOne({ _id: line.productId, businessId: po.businessId }).session(session);
          if (product?.expiryTracking && !receipt.expiryDate) throw fail(`${product.name} requires an expiry date for receipt`);
          const batchNumber = String(receipt.batchNumber || `${po.poNumber}-${String(line.productId).slice(-4)}`).trim();
          const [batch] = await Batch.create([{ businessId: po.businessId, warehouseId: po.warehouseId, productId: line.productId, supplierId: po.supplierId, purchaseOrderId: po._id, batchNumber, quantityReceived: quantity, remainingQty: quantity, unitCost: line.unitPrice, expiryDate: receipt.expiryDate || undefined, receivedAt: new Date() }], { session });
          line.quantityReceived += quantity;
          await StockMovement.create([{ businessId: po.businessId, warehouseId: po.warehouseId, productId: line.productId, performedBy: req.user.userId, type: "stock_in", quantity, reason: `Purchase order ${po.poNumber} received`, batchAllocations: [{ batchId: batch._id, quantity }] }], { session });
          await SupplierLedgerEntry.create([{ businessId: po.businessId, supplierId: po.supplierId, purchaseOrderId: po._id, type: "invoice", amount: quantity * line.unitPrice, note: `Receipt for ${po.poNumber}`, createdBy: req.user.userId }], { session });
          await appendAudit({ businessId: po.businessId, actorId: req.user.userId, action: "PO_RECEIVED", warehouseId: po.warehouseId, entityType: "Batch", entityId: batch._id, after: { productId: product._id, quantity, batchNumber }, reason: po.poNumber, session, ipAddress: req.ip });
        }
        const allReceived = po.items.every(line => line.quantityReceived === line.quantityOrdered);
        po.status = allReceived ? "received" : "partially_received";
        if (allReceived) po.receivedAt = new Date();
      } else throw fail("This purchase order action is not allowed in its current state", 409);
      await po.save({ session });
      await appendAudit({ businessId: po.businessId, actorId: req.user.userId, action: `PO_${action.toUpperCase()}`, warehouseId: po.warehouseId, entityType: "PurchaseOrder", entityId: po._id, before: { status: previous }, after: { status: po.status }, session, ipAddress: req.ip });
    });
    await session.endSession();
    const po = await PurchaseOrder.findById(req.params.id).populate("supplierId", "name").populate("warehouseId", "name code");
    res.json({ success: true, data: po });
  } catch (error) { await session.endSession(); next(error); }
}

export async function listTransfers(req, res, next) {
  try {
    const filter = { businessId: req.user.businessId };
    if (req.user.warehouseId) filter.$or = [{ fromWarehouseId: req.user.warehouseId }, { toWarehouseId: req.user.warehouseId }];
    const rows = await StockTransfer.find(filter).populate("productId", "name sku").populate("fromWarehouseId", "name").populate("toWarehouseId", "name").sort({ created_at: -1 }).limit(200).lean();
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) { next(error); }
}

export async function createTransfer(req, res, next) {
  const session = await mongoose.startSession();
  try {
    let transfer;
    await session.withTransaction(async () => {
      const { sourceBatchId, toWarehouseId, quantity, note = "" } = req.body || {};
      const amount = Number(quantity);
      if (!Number.isInteger(amount) || amount < 1) throw fail("Transfer quantity must be a positive whole number");
      const source = await Batch.findOne({ _id: sourceBatchId, businessId: req.user.businessId }).session(session);
      if (!source) throw fail("Source batch not found", 404);
      if (req.user.warehouseId && String(source.warehouseId) !== String(req.user.warehouseId)) throw fail("You can only transfer stock from your assigned warehouse", 403);
      if (req.user.activeWarehouseId && String(source.warehouseId) !== String(req.user.activeWarehouseId)) throw fail("Source batch is outside the selected warehouse", 403);
      if (String(source.warehouseId) === String(toWarehouseId)) throw fail("Source and destination warehouses must differ");
      const destination = await Warehouse.findOne({ _id: toWarehouseId, businessId: req.user.businessId, isActive: true }).session(session);
      if (!destination) throw fail("Destination warehouse not found", 404);
      const sourceBefore = source.remainingQty;
      const updated = await Batch.findOneAndUpdate({ _id: source._id, remainingQty: { $gte: amount } }, { $inc: { remainingQty: -amount } }, { new: true, session, runValidators: true });
      if (!updated) throw fail("Insufficient source stock", 409);
      let target = await Batch.findOne({ businessId: req.user.businessId, warehouseId: destination._id, productId: source.productId, batchNumber: source.batchNumber }).session(session);
      if (target) {
        target.remainingQty += amount; target.quantityReceived += amount; await target.save({ session });
      } else {
        [target] = await Batch.create([{ businessId: source.businessId, warehouseId: destination._id, productId: source.productId, supplierId: source.supplierId, batchNumber: source.batchNumber, quantityReceived: amount, remainingQty: amount, unitCost: source.unitCost, expiryDate: source.expiryDate, receivedAt: source.receivedAt }], { session });
      }
      [transfer] = await StockTransfer.create([{ businessId: req.user.businessId, fromWarehouseId: source.warehouseId, toWarehouseId: destination._id, productId: source.productId, sourceBatchId: source._id, destinationBatchId: target._id, quantity: amount, note: String(note).trim(), createdBy: req.user.userId }], { session });
      await StockMovement.create([{ businessId: req.user.businessId, warehouseId: source.warehouseId, productId: source.productId, performedBy: req.user.userId, type: "stock_out", quantity: amount, reason: `Transfer to ${destination.name}`, batchAllocations: [{ batchId: source._id, quantity: amount }] }, { businessId: req.user.businessId, warehouseId: destination._id, productId: source.productId, performedBy: req.user.userId, type: "stock_in", quantity: amount, reason: `Transfer from ${source.warehouseId}`, batchAllocations: [{ batchId: target._id, quantity: amount }] }], { session });
      await appendAudit({ businessId: req.user.businessId, actorId: req.user.userId, action: "TRANSFER_OUT", warehouseId: source.warehouseId, entityType: "StockTransfer", entityId: transfer._id, before: { quantity: sourceBefore }, after: { quantity: sourceBefore - amount }, reason: note, session, ipAddress: req.ip });
      await appendAudit({ businessId: req.user.businessId, actorId: req.user.userId, action: "TRANSFER_IN", warehouseId: destination._id, entityType: "StockTransfer", entityId: transfer._id, after: { quantity: target.remainingQty }, reason: note, session, ipAddress: req.ip });
    });
    await session.endSession();
    res.status(201).json({ success: true, data: transfer });
  } catch (error) { await session.endSession(); next(error); }
}

export async function reorderReport(req, res, next) {
  try {
    const warehouseId = await resolveWarehouse(req.user.businessId, scopedWarehouse(req.user, req.query.warehouseId || req.user.activeWarehouseId), req.user);
    const products = await Product.find({ businessId: req.user.businessId }).populate("categoryId", "name").lean();
    const result = [];
    for (const product of products) {
      const batches = await Batch.find({ businessId: req.user.businessId, warehouseId, productId: product._id, remainingQty: { $gt: 0 } }).lean();
      const onHand = batches.reduce((total, batch) => total + batch.remainingQty, 0);
      if (onHand <= product.reorderLevel) result.push({ product, onHand, shortfall: Math.max(product.reorderLevel - onHand, 0), suggestedQty: Math.max(product.reorderQuantity || product.reorderLevel * 2, product.reorderLevel - onHand) });
    }
    res.json({ success: true, count: result.length, data: result });
  } catch (error) { next(error); }
}

export async function supplierLedger(req, res, next) {
  try {
    const supplier = await Supplier.findOne({ _id: req.params.supplierId, businessId: req.user.businessId }).lean();
    if (!supplier) throw fail("Supplier not found", 404);
    const entries = await SupplierLedgerEntry.find({ businessId: req.user.businessId, supplierId: supplier._id }).sort({ created_at: -1 }).lean();
    const ratings = await SupplierRating.find({ businessId: req.user.businessId, supplierId: supplier._id }).populate("purchaseOrderId", "poNumber").sort({ created_at: -1 }).lean();
    const balance = entries.reduce((sum, entry) => sum + entry.amount, 0);
    const averageRating = ratings.length ? ratings.reduce((sum, item) => sum + item.rating, 0) / ratings.length : null;
    res.json({ success: true, data: { supplier, balance, entries, ratings, averageRating } });
  } catch (error) { next(error); }
}

export async function recordSupplierPayment(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const { amount, note = "" } = req.body || {};
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) throw fail("Payment amount must be positive");
    let entry;
    await session.withTransaction(async () => {
      const supplier = await Supplier.findOne({ _id: req.params.supplierId, businessId: req.user.businessId }).session(session);
      if (!supplier) throw fail("Supplier not found", 404);
      [entry] = await SupplierLedgerEntry.create([{ businessId: req.user.businessId, supplierId: supplier._id, type: "payment", amount: -Number(amount), note, createdBy: req.user.userId }], { session });
      await appendAudit({ businessId: req.user.businessId, actorId: req.user.userId, action: "SUPPLIER_PAYMENT", entityType: "SupplierLedgerEntry", entityId: entry._id, after: { amount: entry.amount }, reason: note, session, ipAddress: req.ip });
    });
    await session.endSession();
    res.status(201).json({ success: true, data: entry });
  } catch (error) { await session.endSession(); next(error); }
}

export async function rateSupplier(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const { purchaseOrderId, rating, comment = "" } = req.body || {};
    let row;
    await session.withTransaction(async () => {
      const po = await PurchaseOrder.findOne({ _id: purchaseOrderId, businessId: req.user.businessId, status: "received" }).session(session);
      if (!po) throw fail("A fully received purchase order is required to rate this supplier", 404);
      if (String(po.supplierId) !== String(req.params.supplierId)) throw fail("Purchase order does not belong to this supplier", 400);
      if (req.user.warehouseId && String(po.warehouseId) !== String(req.user.warehouseId)) throw fail("You can only rate orders for your assigned warehouse", 403);
      [row] = await SupplierRating.create([{ businessId: req.user.businessId, supplierId: po.supplierId, purchaseOrderId: po._id, rating: Number(rating), comment, ratedBy: req.user.userId }], { session });
      await appendAudit({ businessId: req.user.businessId, actorId: req.user.userId, action: "SUPPLIER_RATED", entityType: "SupplierRating", entityId: row._id, after: { rating: row.rating }, session, ipAddress: req.ip });
    });
    await session.endSession();
    res.status(201).json({ success: true, data: row });
  } catch (error) { await session.endSession(); next(error); }
}

export async function getAuditLog(req, res, next) {
  try {
    const filter = { businessId: req.user.businessId };
    if (req.query.action) filter.action = String(req.query.action);
    if (req.query.warehouseId) filter.warehouseId = req.query.warehouseId;
    if (req.query.actorId) filter.actorId = req.query.actorId;
    const rows = await AuditLog.find(filter).sort({ sequence: -1 }).limit(Math.min(Number(req.query.limit) || 100, 500)).populate("actorId", "name email").populate("warehouseId", "name code").lean();
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) { next(error); }
}

export async function verifyAuditLog(req, res, next) {
  try {
    const rows = await AuditLog.find({ businessId: req.user.businessId }).sort({ sequence: 1 }).lean();
    let previous = "0".repeat(64); let badSequence = null;
    for (const row of rows) {
      const createdAt = new Date(row.created_at);
      const body = JSON.stringify({ businessId: String(row.businessId), sequence: row.sequence, actorId: String(row.actorId || ""), action: row.action, warehouseId: String(row.warehouseId || ""), entityType: row.entityType, entityId: String(row.entityId || ""), before: row.before ?? null, after: row.after ?? null, reason: row.reason || "", createdAt: createdAt.toISOString() });
      const hash = createHash("sha256").update(`${row.prevHash}|${body}`).digest("hex");
      if (row.prevHash !== previous || row.rowHash !== hash) { badSequence = row.sequence; break; }
      previous = row.rowHash;
    }
    res.json({ success: true, data: { verified: badSequence === null, checked: badSequence === null ? rows.length : badSequence, badSequence } });
  } catch (error) { next(error); }
}

export async function exportAuditCsv(req, res, next) {
  try {
    const rows = await AuditLog.find({ businessId: req.user.businessId }).sort({ sequence: 1 }).populate("actorId", "name email").populate("warehouseId", "name").lean();
    const cell = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const lines = [["sequence", "time", "user", "action", "warehouse", "entity", "reason"], ...rows.map(row => [row.sequence, row.created_at?.toISOString?.() || row.created_at, row.actorId?.name, row.action, row.warehouseId?.name, `${row.entityType}:${row.entityId || ""}`, row.reason])];
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=stockwise-audit.csv");
    res.send(lines.map(line => line.map(cell).join(",")).join("\r\n"));
  } catch (error) { next(error); }
}
