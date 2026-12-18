
import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";

import {
  getServiceCatalog,
  getCategories,
  createCategory,
  updateCategory,
  getPackages,
  createPackage,
  updatePackage,
} from "../controllers/serviceController.js";

const router = Router();
router.get("/", getServiceCatalog);
router.get("/categories", getCategories);
router.post("/categories", protect, authorize("admin"), createCategory,);
router.patch("/categories/:id", protect, authorize("admin"), updateCategory,);
router.get("/packages", getPackages);
router.post("/packages", protect, authorize("admin"), createPackage,);
router.patch("/packages/:id", protect, authorize("admin"), updatePackage,);

export default router;
