import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";

import {
  createCategory,
  getCategories,
  getCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

const router = Router();

router.use(protect);

router.post("/", createCategory);
router.get("/", getCategories);
router.get("/:categoryId", getCategory);
router.patch("/:categoryId", updateCategory);
router.delete("/:categoryId", deleteCategory);

export default router;
