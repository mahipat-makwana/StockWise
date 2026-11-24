import { Router } from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

import {
  createCategory,
  getCategories,
  getCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

const router = Router();

router.use(protect);

router.post("/", authorizeRoles("owner"), createCategory);
router.get("/", getCategories);
router.get("/:categoryId", getCategory);
router.patch("/:categoryId", authorizeRoles("owner"), updateCategory);
router.delete("/:categoryId", authorizeRoles("owner"), deleteCategory);

export default router;
