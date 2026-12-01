# StockWise transformation plan

## Goal and boundaries

Build a separate StockWise MERN application inspired by the supplied `inventory_system` PHP reference. Keep the existing StockWise application and the PHP reference intact. The new application will use React, Node.js, Express, MongoDB, and Mongoose; no PHP/MySQL code or stack change is planned. The plan is approved and implementation is underway in this isolated folder.

The reference README describes three roles (admin, store manager, auditor), multiple warehouses, purchase approvals and receiving, supplier balances and ratings, inter-warehouse transfers, reorder suggestions, and a hash-chained audit log. Its page set also includes dashboard, product/category/supplier/warehouse/user management, stock, purchase orders, and audit. We should reproduce those business capabilities in StockWise while retaining its expiry-aware batch and FEFO behavior.

## Current StockWise baseline

The existing app already has React/Vite pages and Express/Mongoose modules for authentication, users, products, categories, suppliers, batches, stock-in/out/adjustment, alerts, dashboard, and reports. It uses `Business` tenancy, `owner`/`staff` roles, batch-based inventory, FEFO stock-out, and refresh-token authentication. It does not currently model warehouses, purchase orders, supplier ledgers/ratings, transfers, or audit logs. The supplied PHP app is a feature reference, not a set of instructions to execute or files to port literally.

## Proposed capability map

| Capability | StockWise transformation |
| --- | --- |
| Branches | Add warehouses scoped to a business; each manager is assigned warehouse membership. Scope all inventory reads/writes server-side. |
| Roles | Map PHP `admin` to business `owner`; introduce `manager` and read-only `auditor`. Define a permission matrix and enforce it in Express middleware/services and the React route/navigation layer. |
| Inventory | Keep product and batch tracking; associate each batch with a warehouse; calculate stock by product + warehouse; preserve expiry tracking and FEFO allocation within the selected warehouse. |
| Purchase orders | Add draft → submitted → approved → partially received/received and cancelled states; line items, expected date, prices, receiving against batches, and supplier invoice entries. |
| Suppliers | Extend supplier views with purchase history, ledger balance, and post-receipt rating; keep supplier data business-scoped. |
| Transfers | Add transfer records and atomically decrement source batch and credit matching destination batch while retaining batch/expiry/cost provenance. |
| Reordering | Add warehouse-level reorder thresholds/quantities and a report with suggested order quantities and preferred supplier; provide a path to create a PO from suggestions. |
| Audit | Record actor, action, business, warehouse, entity, before/after quantities, reason, timestamp, and request metadata. Add filters, pagination, CSV export, and chain verification. |
| Dashboard/reports | Add warehouse-aware low-stock, expiry, pending PO, stock valuation/movement, and supplier summaries with role-appropriate scope. |
| Operations/security | Retain current credential handling and validation; add CSRF protection if cookie-authenticated state changes are used, server-side authorization, input validation, rate limiting, and production audit/backup practices. |

## Data design (MongoDB/Mongoose)

- `Business`: existing tenant root.
- `User`: existing identity, add role values `owner`, `manager`, `auditor` and manager warehouse assignment (or a membership collection if multi-warehouse membership is later needed).
- `Warehouse`: business reference, code, name, address, active state; unique `(businessId, code)`.
- `Product`, `Category`, `Supplier`: retain existing models and business scope; add preferred supplier, unit cost/reorder quantity as needed.
- `Batch`: retain product, supplier, expiry and FEFO fields; add required `warehouseId`; unique batch identity scoped to product and warehouse.
- `PurchaseOrder`: business, supplier, warehouse, number, status, expected date, totals, notes, creator/approver/receiver timestamps, and embedded or referenced line items with ordered/received quantities.
- `SupplierLedgerEntry`: immutable invoice/payment/adjustment entries referencing supplier and optionally PO; compute balance from entries rather than storing a separately mutable total.
- `SupplierRating`: one rating per received PO, with actor and comment.
- `StockTransfer`: source/destination, product, batch identity, quantity, actor, note, and timestamp.
- `StockMovement`: expand current movement history with warehouse, source document, before/after values and transfer/receipt references.
- `AuditLog`: append-only application records with `prevHash` and `rowHash`; include the action payload needed to verify the chain. Restrict database credentials from updating/deleting these documents and document that hash verification detects edits but cannot prevent a privileged database operator from rewriting the entire chain.

Use MongoDB sessions/transactions for receiving, transfers, PO/ledger changes, and stock changes plus their movement/audit records. This requires MongoDB running as a replica set (including local development); establish and document that prerequisite before implementation. Ensure every operation scopes document IDs by `businessId` and validates warehouse access rather than trusting a client-supplied warehouse ID.

## Application/API shape

Keep the existing React + Vite and Express + Mongoose separation, adding focused `warehouse`, `purchaseOrder`, `transfer`, `supplierLedger`, and `audit` model/service/controller/route modules. Use the existing `/api/v1` convention. Proposed route groups: `/warehouses`, `/purchase-orders` (submit/approve/receive actions), `/transfers`, `/suppliers/:id/ledger`, `/suppliers/:id/ratings`, `/reorder`, and `/audit` (verify/export). Existing product, batch, stock, report, and dashboard endpoints gain warehouse filters and permission checks. Exact endpoint contracts should be finalized with implementation.

React adds warehouse management and selection, PO list/form/detail/receiving, transfer form/history, reorder report, supplier ledger/rating panels, and audit log/verification/export. Dashboard, product/batch, stock, reports, and navigation become warehouse-aware. Auditors receive read-only access; managers are restricted to assigned warehouses; owners administer the business.

## Delivery phases after approval

1. **Foundation:** settle permission matrix and warehouse membership; add warehouse model, indexes, seed/demo setup, and tenant-safe warehouse scoping.
2. **Warehouse inventory:** migrate batch and movement flows to warehouse scope; preserve FEFO; add transfer transaction and transfer history.
3. **Procurement:** implement PO lifecycle, approval permissions, partial receiving into batches, supplier ledger posting, and ratings.
4. **Reorder and insight:** warehouse reorder report, PO creation shortcut, dashboard summaries, and supplier history.
5. **Audit and hardening:** immutable append workflow/hash verification, filters/export, permission review, operational docs, and end-to-end acceptance checks.
6. **Cutover readiness:** seed/restore rehearsal and migration/import strategy if existing StockWise data must be retained; run both projects independently until the new app is accepted.

Each phase should define API contracts, UI states, validation/error behavior, and acceptance criteria before implementation. Stock changes and related PO/transfer/movement/audit records must succeed or roll back together. The existing StockWise checkout currently has unrelated local modifications; implementation must preserve them and work in this separate folder.

## Approved decisions

- Feature scope and phased sequence are approved.
- Each manager is assigned exactly one warehouse.
- Migrate existing StockWise data into the new project/database.
- Owners create users and select `staff`, `manager`, or `auditor` at creation time.

