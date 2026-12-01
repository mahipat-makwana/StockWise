import { Router } from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { generate, getAll, resolve } from "../controllers/alertController.js";

const router = Router();

router.use(protect);

router.post("/generate", authorizeRoles("owner"), generate);
router.get("/", getAll);
router.patch("/:alertId/resolve", authorizeRoles("owner", "staff", "manager"), resolve);

export default router;
