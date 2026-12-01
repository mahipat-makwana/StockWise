import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getBatches,
  getDemandTrend,
  getExpiry,
  getMovements,
  getProducts,
  getSummary,
} from "../controllers/reportController.js";

const router = Router();

router.use(protect);

router.get("/stock-summary", getSummary);
router.get("/product-stock", getProducts);
router.get("/batch-inventory", getBatches);
router.get("/expiry", getExpiry);
router.get("/stock-movements", getMovements);
router.get("/demand-trends", getDemandTrend);

export default router;
