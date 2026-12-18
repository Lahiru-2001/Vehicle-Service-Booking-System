import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: String,
      unique: true,
      immutable: true,
      default: () => `VEH-${randomUUID().toUpperCase()}`,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 30,
    },

    make: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    model: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    manufacturingYear: {
      type: Number,
      min: 1900,
      max: 2100,
      default: null,
    },

    vin: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 50,
      default: "",
    },

    currentOdometer: {
      type: Number,
      min: 0,
      default: null,
    },

    drivetrain: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },

    fuelType: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },

    primaryDriver: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    serviceNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    insuranceProvider: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    insuranceRoadsideContact: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  {
    timestamps: true,
  },
);

const Vehicle = mongoose.model("Vehicle", vehicleSchema);

export default Vehicle;