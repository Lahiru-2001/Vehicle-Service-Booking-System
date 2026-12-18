
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";
import Vehicle from "../models/Vehicle.js";

import asyncHandler from "../utils/asyncHandler.js";
import { validateStrongPassword } from "../utils/passwordValidator.js";

const tokenFor = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

function sendAuthResponse(res, user, statusCode = 200) {
  const token = tokenFor(user._id);

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  return res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      customerId: user.customerId,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
    },
  });
}

export const register = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    password,
    confirmPassword,
    vehicle,
  } = req.body;

  // Basic required field validation.
  if (
    !firstName?.trim() ||
    !lastName?.trim() ||
    !email?.trim() ||
    !phone?.trim() ||
    !password ||
    !confirmPassword
  ) {
    return res.status(400).json({
      success: false,
      message: "Please complete all required fields.",
    });
  }

  if (
    typeof vehicle?.registrationNumber !== "string" ||
    typeof vehicle?.model !== "string" ||
    !vehicle.registrationNumber.trim() ||
    !vehicle.model.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Vehicle registration number and model are required.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone.trim();
  const normalizedVehicleNumber =
    vehicle.registrationNumber.trim().toUpperCase();

  const cleanFirstName = firstName.trim();
  const cleanLastName = lastName.trim();

  // Validate email.
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email address.",
    });
  }

  // Validate phone.
  const phoneRegex = /^\+?[0-9\s()-]{7,20}$/;

  if (!phoneRegex.test(normalizedPhone)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid phone number.",
    });
  }

  // Validate password strength.
  const passwordCheck = validateStrongPassword(password);

  if (!passwordCheck.valid) {
    return res.status(400).json({
      success: false,
      message: passwordCheck.message,
    });
  }

  // Confirm password.
  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Create Password and Confirm Password do not match.",
    });
  }

  // Validate vehicle model.
  if (vehicle.model.trim().length > 100) {
    return res.status(400).json({
      success: false,
      message: "Vehicle model cannot exceed 100 characters.",
    });
  }

  // Check duplicate email.
  const existingEmail = await User.findOne({
    email: normalizedEmail,
  }).select("_id");

  if (existingEmail) {
    return res.status(409).json({
      success: false,
      field: "email",
      message: "This email address is already registered.",
    });
  }

  // Check duplicate phone.
  const existingPhone = await User.findOne({
    phone: normalizedPhone,
  }).select("_id");

  if (existingPhone) {
    return res.status(409).json({
      success: false,
      field: "phone",
      message: "This phone number is already registered.",
    });
  }

  // Check duplicate vehicle registration number.
  const existingVehicle = await Vehicle.findOne({
    registrationNumber: normalizedVehicleNumber,
  }).select("_id");

  if (existingVehicle) {
    return res.status(409).json({
      success: false,
      field: "vehicle",
      message: "This vehicle registration number is already registered.",
    });
  }

  const session = await mongoose.startSession();

  let savedUser;
  let savedVehicle;

  try {
    await session.withTransaction(async () => {
      const users = await User.create(
        [
          {
            firstName: cleanFirstName,
            lastName: cleanLastName,
            fullName: `${cleanFirstName} ${cleanLastName}`,
            email: normalizedEmail,
            phone: normalizedPhone,
            password,
            role: "customer",
            status: "Customer",
            isActive: true,
          },
        ],
        { session }
      );

      savedUser = users[0];

      const vehicles = await Vehicle.create(
        [
          {
            owner: savedUser._id,
            registrationNumber: normalizedVehicleNumber,
            model: vehicle.model.trim(),
            status: "Active",
          },
        ],
        { session }
      );

      savedVehicle = vehicles[0];
    });
  } catch (error) {
    if (error.code === 11000) {
      const duplicateField = Object.keys(
        error.keyPattern || {}
      )[0];

      const messages = {
        email: "This email address is already registered.",
        phone: "This phone number is already registered.",
        registrationNumber:
          "This vehicle registration number is already registered.",
      };

      return res.status(409).json({
        success: false,
        field: duplicateField,
        message:
          messages[duplicateField] ||
          "A record with this information already exists.",
      });
    }

    throw error;
  } finally {
    await session.endSession();
  }

  // Generate JWT after successful database transaction.
  const token = tokenFor(savedUser._id);

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  return res.status(201).json({
    success: true,
    message: "Your account and vehicle have been registered successfully!",

    token,

    user: {
      id: savedUser._id,
      customerId: savedUser.customerId,
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      fullName: savedUser.fullName,
      email: savedUser.email,
      phone: savedUser.phone,
      role: savedUser.role,
      status: savedUser.status,
      createdAt: savedUser.createdAt,
    },

    vehicle: {
      id: savedVehicle._id,
      vehicleId: savedVehicle.vehicleId,
      registrationNumber: savedVehicle.registrationNumber,
      model: savedVehicle.model,
      status: savedVehicle.status,
      createdAt: savedVehicle.createdAt,
    },
  });
});


export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate required fields
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Email address and password are required.",
    });
  }

  // Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // Find user and explicitly include the password hash
  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  // Check email and password
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({
      success: false,
      message: "Incorrect email address or password.",
    });
  }

  // Check account status
  if (!user.isActive || user.status === "Inactive") {
    return res.status(403).json({
      success: false,
      message: "Your account is inactive. Please contact support.",
    });
  }

  // Check user role
  if (!["customer", "admin"].includes(user.role)) {
    return res.status(403).json({
      success: false,
      message: "This account does not have a valid role.",
    });
  }
  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Login successful!",
    token,
    user: {
      id: user._id,
      customerId: user.customerId,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      customerId: req.user.customerId,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      fullName: req.user.fullName,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role,
      status: req.user.status,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
  });

  res.json({
    success: true,
    message: "Logged out successfully.",
  });
});
