import { Router } from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import {
  getStockHistory,
  stockAdjustmentController,
  stockInController,
  stockOutController,
} from "../controllers/stockController.js";

const router = Router();

router.use(protect);

router.post("/in", authorizeRoles("owner", "staff", "manager"), stockInController);
router.post("/out", authorizeRoles("owner", "staff", "manager"), stockOutController);
router.post("/adjustment", authorizeRoles("owner", "staff", "manager"), stockAdjustmentController);
router.get("/history", getStockHistory);

export default router;
