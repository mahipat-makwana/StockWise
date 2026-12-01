import { Router } from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { createWarehouse, listWarehouses, updateWarehouse } from "../controllers/warehouseController.js";
const router = Router();
router.use(protect);
router.get("/", listWarehouses);
router.post("/", authorizeRoles("owner"), createWarehouse);
router.patch("/:id", authorizeRoles("owner"), updateWarehouse);
export default router;
