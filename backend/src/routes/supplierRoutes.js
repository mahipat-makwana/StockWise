import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";

import {
  createSupplier,
  getSuppliers,
  getSupplier,
  updateSupplier,
  deleteSupplier,
} from "../controllers/supplierController.js";

const router = Router();

router.use(protect);

router.post("/", createSupplier);
router.get("/", getSuppliers);
router.get("/:supplierId", getSupplier);
router.patch("/:supplierId", updateSupplier);
router.delete("/:supplierId", deleteSupplier);

export default router;
