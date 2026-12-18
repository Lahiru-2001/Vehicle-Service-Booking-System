import { Router } from "express";

import { protect, authorize } from "../middleware/auth.js";

import {
  getCustomerProfile,
  updateCustomerProfile,
  getCustomerVehicles,
  addCustomerVehicle,
  updateCustomerVehicle,
} from "../controllers/customerProfileController.js";

const router = Router();

router.use(protect, authorize("customer"));

router.get("/profile", getCustomerProfile);
router.put("/profile", updateCustomerProfile);
router.get("/vehicles", getCustomerVehicles);
router.post("/vehicles", addCustomerVehicle);
router.put("/vehicles/:id", updateCustomerVehicle);

export default router;