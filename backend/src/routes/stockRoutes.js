import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getStockHistory,
  stockAdjustmentController,
  stockInController,
  stockOutController,
} from "../controllers/stockController.js";

const router = Router();

router.use(protect);

router.post("/in", stockInController);
router.post("/out", stockOutController);
router.post("/adjustment", stockAdjustmentController);
router.get("/history", getStockHistory);

export default router;
