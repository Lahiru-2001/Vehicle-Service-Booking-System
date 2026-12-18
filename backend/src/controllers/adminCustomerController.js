
import mongoose from "mongoose";
import crypto from "node:crypto";

import User from "../models/User.js";
import Vehicle from "../models/Vehicle.js";
import asyncHandler from "../utils/asyncHandler.js";

// GET /api/customers
// List customer accounts with their vehicles.
export const getCustomers = asyncHandler(async (req, res) => {
  const customers = await User.find({ role: "customer" })
    .select("-password")
    .sort({ createdAt: -1 })
    .lean();

  const customerIds = customers.map((customer) => customer._id);

  const vehicles = await Vehicle.find({
    owner: { $in: customerIds },
  })
    .sort({ createdAt: -1 })
    .lean();

  const vehiclesByOwner = new Map();

  for (const vehicle of vehicles) {
    const ownerId = String(vehicle.owner);

    if (!vehiclesByOwner.has(ownerId)) {
      vehiclesByOwner.set(ownerId, []);
    }

    vehiclesByOwner.get(ownerId).push(vehicle);
  }

  const result = customers.map((customer) => ({
    ...customer,
    id: String(customer._id),
    vehicles: (vehiclesByOwner.get(String(customer._id)) || []).map(
      (vehicle) => ({
        ...vehicle,
        id: String(vehicle._id),
        plate: vehicle.registrationNumber,
      })
    ),
  }));

  res.json({
    success: true,
    count: result.length,
    customers: result,
  });
});

// PATCH /api/customers/:id
// Update a customer's name, email and phone.
export const updateCustomer = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone } = req.body;

  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof email !== "string" ||
    typeof phone !== "string" ||
    !firstName.trim() ||
    !lastName.trim() ||
    !email.trim() ||
    !phone.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "First name, last name, email and phone are required.",
    });
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone.trim();

  const duplicate = await User.findOne({
    _id: { $ne: req.params.id },
    $or: [
      { email: normalizedEmail },
      { phone: normalizedPhone },
    ],
  }).select("email phone");

  if (duplicate) {
    return res.status(409).json({
      success: false,
      message:
        duplicate.email === normalizedEmail
          ? "This email address is already registered."
          : "This phone number is already registered.",
    });
  }

  const customer = await User.findOneAndUpdate(
    {
      _id: req.params.id,
      role: "customer",
    },
    {
      $set: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        email: normalizedEmail,
        phone: normalizedPhone,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  ).select("-password");

  if (!customer) {
    return res.status(404).json({
      success: false,
      message: "Customer not found.",
    });
  }

  res.json({
    success: true,
    message: "Customer updated successfully.",
    customer: {
      ...customer.toObject(),
      id: String(customer._id),
      vehicles: [],
    },
  });
});

// POST /api/customers
// Admin-created customer account.
export const createCustomer = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone } = req.body;

  if (
    !firstName?.trim() ||
    !lastName?.trim() ||
    !email?.trim() ||
    !phone?.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Please complete all customer details.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone.trim();

  const existing = await User.findOne({
    $or: [
      { email: normalizedEmail },
      { phone: normalizedPhone },
    ],
  }).select("email phone");

  if (existing) {
    return res.status(409).json({
      success: false,
      message:
        existing.email === normalizedEmail
          ? "This email address is already registered."
          : "This phone number is already registered.",
    });
  }

  const temporaryPassword = crypto.randomBytes(32).toString("hex");

  const customer = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    fullName: `${firstName.trim()} ${lastName.trim()}`,
    email: normalizedEmail,
    phone: normalizedPhone,
    password: temporaryPassword,
    role: "customer",
    status: "Customer",
    isActive: true,
  });

  res.status(201).json({
    success: true,
    message: "Customer account created.",
    customer: {
      id: String(customer._id),
      customerId: customer.customerId,
      firstName: customer.firstName,
      lastName: customer.lastName,
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      role: customer.role,
      status: customer.status,
      createdAt: customer.createdAt,
      vehicles: [],
    },
  });
});

// POST /api/customers/:id/vehicles
// Add a vehicle for an existing customer.
export const addCustomerVehicle = asyncHandler(
  async (req, res) => {
    const { registrationNumber, model } = req.body;

    if (
      !mongoose.isValidObjectId(req.params.id) ||
      typeof registrationNumber !== "string" ||
      typeof model !== "string" ||
      !registrationNumber.trim() ||
      !model.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer, registration number and model are required.",
      });
    }

    const customer = await User.findOne({
      _id: req.params.id,
      role: "customer",
    }).select("_id");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const normalizedRegistration =
      registrationNumber.trim().toUpperCase();

    const duplicate = await Vehicle.findOne({
      registrationNumber: normalizedRegistration,
    }).select("_id");

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "This vehicle registration number is already registered.",
      });
    }

    const vehicle = await Vehicle.create({
      owner: customer._id,
      registrationNumber: normalizedRegistration,
      model: model.trim(),
      status: "Active",
    });

    res.status(201).json({
      success: true,
      message: "Vehicle added successfully.",
      vehicle: {
        ...vehicle.toObject(),
        id: String(vehicle._id),
        plate: vehicle.registrationNumber,
      },
    });
  }
);
