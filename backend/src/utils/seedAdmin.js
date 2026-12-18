
import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/User.js";

try {
  await connectDB();

  const {
    ADMIN_NAME,
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
    ADMIN_PHONE,
  } = process.env;

  if (
    !ADMIN_NAME ||
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD ||
    !ADMIN_PHONE
  ) {
    throw new Error(
      "Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_PHONE in .env."
    );
  }

  const fullName = ADMIN_NAME.trim();
  const parts = fullName.split(/\s+/);

  const firstName = parts.shift() || "System";
  const lastName = parts.join(" ") || "Administrator";

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const phone = ADMIN_PHONE.trim();

  let user = await User.findOne({ email });

  if (user) {
    // Update the existing admin account
    user.firstName = firstName;
    user.lastName = lastName;
    user.fullName = fullName;
    user.phone = phone;
    user.password = ADMIN_PASSWORD;
    user.role = "admin";
    user.status = "Admin";
    user.isActive = true;

    await user.save();
  } else {
    // Create a new admin account
    await User.create({
      firstName,
      lastName,
      fullName,
      email,
      phone,
      password: ADMIN_PASSWORD,
      role: "admin",
      status: "Admin",
      isActive: true,
    });
  }

  console.log(`Admin account ready: ${email}`);
} catch (error) {
  console.error("Admin seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
