import { Router } from "express";

import {
  createBooking,
  getMyBookings,
  getAllBookingsForAdmin,
  updateBookingStatusByAdmin,
} from "../controllers/bookingController.js";

import {
  protect,
  authorize,
} from "../middleware/auth.js";

const router = Router();

router.post("/", protect, authorize("customer"), createBooking);
router.get("/my-bookings", protect, authorize("customer"), getMyBookings);
router.get("/admin/all", protect, authorize("admin"), getAllBookingsForAdmin);
router.patch("/:id/status", protect, authorize("admin"), updateBookingStatusByAdmin);

export default router;