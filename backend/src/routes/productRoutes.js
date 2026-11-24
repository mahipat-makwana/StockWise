import { Router } from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

import {
  create,
  getAll,
  getOne,
  update,
  remove,
} from "../controllers/productController.js";

const router = Router();

router.use(protect);

router.post("/", authorizeRoles("owner"), create);
router.get("/", getAll);
router.get("/:productId", getOne);
router.patch("/:productId", authorizeRoles("owner"), update);
router.delete("/:productId", authorizeRoles("owner"), remove);

export default router;
