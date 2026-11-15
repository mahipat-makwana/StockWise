import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";

import {
  create,
  getAll,
  getOne,
  update,
  remove,
} from "../controllers/productController.js";

const router = Router();

router.use(protect);

router.post("/", create);
router.get("/", getAll);
router.get("/:productId", getOne);
router.patch("/:productId", update);
router.delete("/:productId", remove);

export default router;
