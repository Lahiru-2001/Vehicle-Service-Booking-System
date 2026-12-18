import mongoose from "mongoose";

import Booking from "../models/Booking.js";
import Vehicle from "../models/Vehicle.js";
import ServicePackage from "../models/ServicePackage.js";
import asyncHandler from "../utils/asyncHandler.js";
import User from "../models/User.js";
import ServiceCategory from "../models/ServiceCategory.js";

const TAX_RATE = 8;

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}


export const createBooking = asyncHandler(async (req, res) => {
  const {
    vehicleId,
    serviceIds,
    appointmentDate,
    timeSlot,
    notes = "",
  } = req.body;

  if (
    !vehicleId ||
    !Array.isArray(serviceIds) ||
    serviceIds.length === 0 ||
    !appointmentDate ||
    !timeSlot
  ) {
    return sendError(
      res,
      400,
      "Please select a vehicle, services, date and time."
    );
  }

  if (!mongoose.isValidObjectId(vehicleId)) {
    return sendError(res, 400, "Invalid vehicle selection.");
  }

  if (
    serviceIds.some(
      (id) => !mongoose.isValidObjectId(id)
    )
  ) {
    return sendError(
      res,
      400,
      "One or more selected service packages are invalid."
    );
  }

  const uniqueServiceIds = [
    ...new Set(serviceIds.map(String)),
  ];

  if (uniqueServiceIds.length !== serviceIds.length) {
    return sendError(
      res,
      400,
      "Please remove duplicate service packages."
    );
  }

  const vehicle = await Vehicle.findOne({
    _id: vehicleId,
    owner: req.user._id,
    status: "Active",
  }).select(
    "_id make model registrationNumber vehicleId"
  );

  if (!vehicle) {
    return sendError(
      res,
      404,
      "Selected vehicle was not found in your account."
    );
  }

  const packages = await ServicePackage.find({
    _id: { $in: uniqueServiceIds },
    status: "Active",
  }).select(
    "_id name sku baseLaborCost duration"
  );

  if (packages.length !== uniqueServiceIds.length) {
    return sendError(
      res,
      400,
      "One or more packages are unavailable. Refresh the page and try again."
    );
  }

  const bookingServices = packages.map((servicePackage) => ({
    servicePackage: servicePackage._id,
    packageName: servicePackage.name,
    sku: servicePackage.sku,
    laborCost: Number(servicePackage.baseLaborCost),
    duration: Number(servicePackage.duration),
  }));

  const laborSubtotal = Number(
    bookingServices
      .reduce((sum, item) => sum + item.laborCost, 0)
      .toFixed(2)
  );

  const taxAmount = Number(
    (laborSubtotal * TAX_RATE / 100).toFixed(2)
  );

  const estimatedTotal = Number(
    (laborSubtotal + taxAmount).toFixed(2)
  );

  const date = new Date(appointmentDate);

  if (Number.isNaN(date.getTime())) {
    return sendError(
      res,
      400,
      "Please select a valid appointment date."
    );
  }

  const selectedDate = date.toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  if (selectedDate < today) {
    return sendError(
      res,
      400,
      "Appointment date cannot be in the past."
    );
  }

  if (typeof timeSlot !== "string" || !timeSlot.trim()) {
    return sendError(
      res,
      400,
      "Please select an appointment time."
    );
  }

  if (
    typeof notes !== "string" ||
    notes.length > 1000
  ) {
    return sendError(
      res,
      400,
      "Notes cannot exceed 1000 characters."
    );
  }

  const booking = await Booking.create({
    customer: req.user._id,
    vehicle: vehicle._id,
    services: bookingServices,
    appointmentDate: date,
    timeSlot: timeSlot.trim(),
    notes: notes.trim(),
    laborSubtotal,
    taxRate: TAX_RATE,
    taxAmount,
    estimatedTotal,
    status: "Pending",
    paymentStatus: "Unpaid",
  });

  await booking.populate([
    {
      path: "vehicle",
      select: "vehicleId make model registrationNumber",
    },
    {
      path: "customer",
      select: "customerId firstName lastName fullName email phone",
    },
  ]);

  return res.status(201).json({
    success: true,
    message: "Your service booking has been submitted successfully.",
    data: {
      booking,
    },
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    customer: req.user._id,
  })
    .populate({
      path: "customer",
      model: User,
      select:
        "customerId firstName lastName fullName email phone residentialAddress drivingLicenseNumber",
    })
    .populate({
      path: "vehicle",
      model: Vehicle,
      select:
        "vehicleId owner registrationNumber make model manufacturingYear vin currentOdometer drivetrain fuelType primaryDriver serviceNotes insuranceProvider insuranceRoadsideContact status createdAt updatedAt",
    })
    .populate({
      path: "services.servicePackage",
      model: ServicePackage,
      select:
        "name sku category bayType duration baseLaborCost partsCost certification description checkpoints status",
      populate: {
        path: "category",
        model: ServiceCategory,
        select: "name description bayType icon color status",
      },
    })
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({
    success: true,
    count: bookings.length,
    data: {
      bookings,
    },
  });
});

export const getAllBookingsForAdmin = asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate({
      path: "customer",
      model: User,
      select: "customerId firstName lastName fullName email phone",
    })
    .populate({
      path: "vehicle",
      model: Vehicle,
      select:
        "vehicleId registrationNumber make model manufacturingYear currentOdometer vin",
    })
    .populate({
      path: "services.servicePackage",
      model: ServicePackage,
      select:
        "name sku category bayType duration baseLaborCost partsCost status",
      populate: {
        path: "category",
        model: ServiceCategory,
        select: "name bayType icon color status",
      },
    })
    .sort({ createdAt: -1 })
    .lean();

  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

  const sevenDaysAgo = new Date(startOfToday);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const stats = {
    totalBookings: bookings.length,

    pendingReview: bookings.filter(
      (booking) => booking.status === "Pending"
    ).length,

    scheduledToday: bookings.filter(
      (booking) =>
        booking.status === "Confirmed" &&
        new Date(booking.appointmentDate) >= startOfToday &&
        new Date(booking.appointmentDate) < startOfTomorrow
    ).length,

    inService: bookings.filter(
      (booking) => booking.status === "In Progress"
    ).length,

    completedToday: bookings.filter(
      (booking) =>
        booking.status === "Completed" &&
        booking.updatedAt &&
        new Date(booking.updatedAt) >= startOfToday &&
        new Date(booking.updatedAt) < startOfTomorrow
    ).length,

    cancelledRejected: bookings.filter(
      (booking) =>
        ["Cancelled", "Rejected"].includes(booking.status) &&
        booking.updatedAt &&
        new Date(booking.updatedAt) >= sevenDaysAgo
    ).length,
  };

  return res.status(200).json({
    success: true,
    stats,
    bookings,
  });
});

export const updateBookingStatusByAdmin = asyncHandler(
  async (req, res) => {
    const { status } = req.body;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const allowedStatuses = ["Confirmed", "Rejected"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Only Confirmed or Rejected status is allowed here.",
      });
    }

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: `This booking cannot be changed because its current status is ${booking.status}.`,
      });
    }

    booking.status = status;
    await booking.save();

    await booking.populate([
      {
        path: "customer",
        select: "customerId firstName lastName fullName email phone",
      },
      {
        path: "vehicle",
        select:
          "vehicleId registrationNumber make model manufacturingYear currentOdometer vin",
      },
      {
        path: "services.servicePackage",
        select:
          "name sku category bayType duration baseLaborCost partsCost",
        populate: {
          path: "category",
          select: "name bayType icon color",
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      message:
        status === "Confirmed"
          ? "Booking accepted successfully."
          : "Booking rejected successfully.",
      booking,
    });
  }
);
