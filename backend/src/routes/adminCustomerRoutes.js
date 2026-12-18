import { Router } from "express";

import { protect, authorize } from "../middleware/auth.js";

import {
  getCustomers,
  createCustomer,
  updateCustomer,
  addCustomerVehicle,
} from "../controllers/adminCustomerController.js";

const router = Router();
router.use(protect, authorize("admin"));

router.get("/", getCustomers);
router.post("/", createCustomer);
router.patch("/:id", updateCustomer);
router.post("/:id/vehicles", addCustomerVehicle);

export default router;