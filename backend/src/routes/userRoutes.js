import { Router } from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import {
  getMe,
  getStaff,
  createStaff,
  removeStaff,
  reactivateStaff,
  updateMyPassword,
} from "../controllers/userController.js";

const router = Router();

router.use(protect);

router.get("/me", getMe);
router.patch("/me/password", updateMyPassword);
router.get("/staff", authorizeRoles("owner"), getStaff);
router.post("/staff", authorizeRoles("owner"), createStaff);
router.delete("/staff/:staffId", authorizeRoles("owner"), removeStaff);
router.patch("/staff/:staffId/reactivate", authorizeRoles("owner"), reactivateStaff);

export default router;
