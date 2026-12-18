import User from "../models/User.js";
import Vehicle from "../models/Vehicle.js";
import asyncHandler from "../utils/asyncHandler.js";

const vehicleFields = [
  "registrationNumber",
  "make",
  "model",
  "manufacturingYear",
  "vin",
  "currentOdometer",
  "drivetrain",
  "fuelType",
  "primaryDriver",
  "serviceNotes",
  "insuranceProvider",
  "insuranceRoadsideContact",
];

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validateRequiredFields(data, fields) {
  const missing = fields.filter((field) => {
    const value = data[field];

    return (
      value === undefined ||
      value === null ||
      String(value).trim() === ""
    );
  });

  if (missing.length > 0) {
    return `Please complete all required fields: ${missing.join(", ")}.`;
  }

  return null;
}

export const getCustomerProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select(
    "customerId firstName lastName fullName email phone residentialAddress drivingLicenseNumber createdAt",
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "Customer profile was not found.",
    });
  }

  res.status(200).json({
    success: true,
    profile: user,
  });
});

export const updateCustomerProfile = asyncHandler(
  async (req, res) => {
    const residentialAddress = cleanText(
      req.body.residentialAddress,
    );

    const drivingLicenseNumber = cleanText(
      req.body.drivingLicenseNumber,
    );

    if (!residentialAddress || !drivingLicenseNumber) {
      return res.status(400).json({
        success: false,
        message:
          "Residential address and driving license number are required.",
      });
    }

    if (residentialAddress.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Residential address is too long.",
      });
    }

    if (drivingLicenseNumber.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Driving license number is too long.",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          residentialAddress,
          drivingLicenseNumber,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    ).select(
      "customerId firstName lastName fullName email phone residentialAddress drivingLicenseNumber createdAt",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer profile was not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      profile: user,
    });
  },
);

export const getCustomerVehicles = asyncHandler(
  async (req, res) => {
    const vehicles = await Vehicle.find({
      owner: req.user._id,
      status: "Active",
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      vehicles,
    });
  },
);

function validateVehicleData(body) {
  const requiredFields = [
    "registrationNumber",
    "make",
    "model",
    "manufacturingYear",
    "vin",
    "currentOdometer",
    "drivetrain",
    "fuelType",
    "primaryDriver",
    "serviceNotes",
    "insuranceProvider",
    "insuranceRoadsideContact",
  ];

  const missingMessage = validateRequiredFields(
    body,
    requiredFields,
  );

  if (missingMessage) {
    return missingMessage;
  }

  const year = Number(body.manufacturingYear);
  const odometer = Number(body.currentOdometer);

  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    return "Please enter a valid manufacturing year.";
  }

  if (!Number.isFinite(odometer) || odometer < 0) {
    return "Please enter a valid odometer reading.";
  }

  return null;
}

function prepareVehicleData(body) {
  return {
    registrationNumber: cleanText(
      body.registrationNumber,
    ).toUpperCase(),

    make: cleanText(body.make),
    model: cleanText(body.model),

    manufacturingYear: Number(
      body.manufacturingYear,
    ),

    vin: cleanText(body.vin).toUpperCase(),

    currentOdometer: Number(
      body.currentOdometer,
    ),

    drivetrain: cleanText(body.drivetrain),
    fuelType: cleanText(body.fuelType),
    primaryDriver: cleanText(body.primaryDriver),
    serviceNotes: cleanText(body.serviceNotes),
    insuranceProvider: cleanText(body.insuranceProvider),
    insuranceRoadsideContact: cleanText(
      body.insuranceRoadsideContact,
    ),
  };
}

export const addCustomerVehicle = asyncHandler(
  async (req, res) => {
    const validationMessage = validateVehicleData(
      req.body,
    );

    if (validationMessage) {
      return res.status(400).json({
        success: false,
        message: validationMessage,
      });
    }

    const data = prepareVehicleData(req.body);

    const existingVehicle = await Vehicle.findOne({
      registrationNumber: data.registrationNumber,
    }).select("_id");

    if (existingVehicle) {
      return res.status(409).json({
        success: false,
        message:
          "This registration number is already registered.",
      });
    }

    const vehicle = await Vehicle.create({
      ...data,
      owner: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Vehicle added successfully.",
      vehicle,
    });
  },
);

export const updateCustomerVehicle = asyncHandler(
  async (req, res) => {
    const validationMessage = validateVehicleData(
      req.body,
    );

    if (validationMessage) {
      return res.status(400).json({
        success: false,
        message: validationMessage,
      });
    }

    const data = prepareVehicleData(req.body);

    const duplicateVehicle = await Vehicle.findOne({
      registrationNumber: data.registrationNumber,
      _id: { $ne: req.params.id },
    }).select("_id");

    if (duplicateVehicle) {
      return res.status(409).json({
        success: false,
        message:
          "This registration number is already registered.",
      });
    }

    const vehicle = await Vehicle.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.user._id,
      },
      {
        $set: data,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message:
          "Vehicle not found or you do not have permission to edit it.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Vehicle updated successfully.",
      vehicle,
    });
  },
);