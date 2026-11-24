import { Router } from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

import {
  createSupplier,
  getSuppliers,
  getSupplier,
  updateSupplier,
  deleteSupplier,
} from "../controllers/supplierController.js";

const router = Router();

router.use(protect);

router.post("/", authorizeRoles("owner"), createSupplier);
router.get("/", getSuppliers);
router.get("/:supplierId", getSupplier);
router.patch("/:supplierId", authorizeRoles("owner"), updateSupplier);
router.delete("/:supplierId", authorizeRoles("owner"), deleteSupplier);

export default router;
