import { Router } from "express";
import { authorizeRoles, protect } from "../middleware/authMiddleware.js";
import { createPurchaseOrder, createTransfer, exportAuditCsv, getAuditLog, listPurchaseOrders, listTransfers, reorderReport, transitionPurchaseOrder, verifyAuditLog } from "../controllers/procurementController.js";

const router = Router();
router.use(protect);
router.get("/purchase-orders", listPurchaseOrders);
router.post("/purchase-orders", authorizeRoles("owner", "manager", "staff"), createPurchaseOrder);
router.post("/purchase-orders/:id/submit", authorizeRoles("owner", "manager", "staff"), transitionPurchaseOrder);
router.post("/purchase-orders/:id/approve", authorizeRoles("owner", "manager"), transitionPurchaseOrder);
router.post("/purchase-orders/:id/receive", authorizeRoles("owner", "manager"), transitionPurchaseOrder);
router.post("/purchase-orders/:id/cancel", authorizeRoles("owner"), transitionPurchaseOrder);
router.get("/transfers", listTransfers);
router.post("/transfers", authorizeRoles("owner"), createTransfer);
router.get("/reorder", reorderReport);
router.get("/audit", authorizeRoles("owner", "auditor"), getAuditLog);
router.get("/audit/verify", authorizeRoles("owner", "auditor"), verifyAuditLog);
router.get("/audit/export", authorizeRoles("owner", "auditor"), exportAuditCsv);
export default router;
