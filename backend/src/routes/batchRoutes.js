import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";

import { getAll, getOne } from "../controllers/batchController.js";

const router = Router();

router.use(protect);

router.get("/", getAll);
router.get("/:batchId", getOne);

export default router;
