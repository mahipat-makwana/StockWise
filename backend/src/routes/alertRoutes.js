import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { generate, getAll, resolve } from "../controllers/alertController.js";

const router = Router();

router.use(protect);

router.post("/generate", generate);
router.get("/", getAll);
router.patch("/:alertId/resolve", resolve);

export default router;
