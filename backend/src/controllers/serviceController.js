
import mongoose from "mongoose";

import ServiceCategory from "../models/ServiceCategory.js";
import ServicePackage from "../models/ServicePackage.js";
import asyncHandler from "../utils/asyncHandler.js";

const categoryFields = [
  "name",
  "description",
  "bayType",
  "icon",
  "color",
  "status",
];

const packageFields = [
  "name",
  "sku",
  "category",
  "bayType",
  "duration",
  "baseLaborCost",
  "partsCost",
  "certification",
  "description",
  "checkpoints",
  "status",
];

function pickFields(body = {}, fields) {
  return Object.fromEntries(
    fields
      .filter((field) =>
        Object.prototype.hasOwnProperty.call(body, field),
      )
      .map((field) => [field, body[field]]),
  );
}

function cleanStrings(data) {
  for (const key of Object.keys(data)) {
    if (typeof data[key] === "string") {
      data[key] = data[key].trim();
    }
  }

  return data;
}

function normalizeCheckpoints(data) {
  if (!Array.isArray(data.checkpoints)) {
    return data;
  }

  data.checkpoints = data.checkpoints
    .map((checkpoint) => ({
      text:
        typeof checkpoint === "string"
          ? checkpoint.trim()
          : String(checkpoint?.text ?? "").trim(),
    }))
    .filter((checkpoint) => checkpoint.text);

  return data;
}

function validateRequired(data, fields) {
  const missing = fields.filter((field) => {
    const value = data[field];

    return (
      value === undefined ||
      value === null ||
      (typeof value === "string" && !value.trim()) ||
      (Array.isArray(value) && value.length === 0)
    );
  });

  if (missing.length > 0) {
    const error = new Error(
      `Please complete all required fields: ${missing.join(", ")}.`,
    );

    error.statusCode = 400;
    throw error;
  }
}

function handleDuplicateError(error, fieldName) {
  if (error?.code === 11000) {
    const duplicateError = new Error(
      `${fieldName} already exists. Please use a unique value.`,
    );

    duplicateError.statusCode = 409;
    return duplicateError;
  }

  return error;
}

export const getServiceCatalog = asyncHandler(
  async (req, res) => {
    const [categories, packages] = await Promise.all([
      ServiceCategory.find()
        .sort({ createdAt: -1 })
        .lean(),

      ServicePackage.find()
        .populate("category", "name status")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        categories,
        packages,
      },
    });
  },
);

export const getCategories = asyncHandler(
  async (req, res) => {
    const categories = await ServiceCategory.find()
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: { categories },
    });
  },
);

export const createCategory = asyncHandler(
  async (req, res) => {
    const data = cleanStrings(
      pickFields(req.body, categoryFields),
    );

    validateRequired(data, categoryFields);

    try {
      const category = await ServiceCategory.create(data);

      res.status(201).json({
        success: true,
        message: "Category created successfully.",
        data: { category },
      });
    } catch (error) {
      throw handleDuplicateError(error, "Category name");
    }
  },
);

export const updateCategory = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      const error = new Error("Invalid category ID.");
      error.statusCode = 400;
      throw error;
    }

    const data = cleanStrings(
      pickFields(req.body, categoryFields),
    );

    if (Object.keys(data).length === 0) {
      const error = new Error("No category fields provided.");
      error.statusCode = 400;
      throw error;
    }

    validateRequired(data, Object.keys(data));

    try {
      const category = await ServiceCategory.findByIdAndUpdate(
        id,
        { $set: data },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!category) {
        const error = new Error("Category not found.");
        error.statusCode = 404;
        throw error;
      }

      res.status(200).json({
        success: true,
        message: "Category updated successfully.",
        data: { category },
      });
    } catch (error) {
      throw handleDuplicateError(error, "Category name");
    }
  },
);

export const getPackages = asyncHandler(
  async (req, res) => {
    const packages = await ServicePackage.find()
      .populate("category", "name status")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: { packages },
    });
  },
);

export const createPackage = asyncHandler(
  async (req, res) => {
    let data = pickFields(req.body, packageFields);

    data = cleanStrings(data);
    data = normalizeCheckpoints(data);

    validateRequired(data, packageFields);

    if (!mongoose.isValidObjectId(data.category)) {
      const error = new Error(
        "Please select a valid service category.",
      );

      error.statusCode = 400;
      throw error;
    }

    const category = await ServiceCategory.findById(
      data.category,
    );

    if (!category) {
      const error = new Error(
        "The selected service category does not exist.",
      );

      error.statusCode = 400;
      throw error;
    }

    if (
      !Number.isFinite(Number(data.duration)) ||
      Number(data.duration) < 1
    ) {
      const error = new Error(
        "Duration must be at least 1 minute.",
      );

      error.statusCode = 400;
      throw error;
    }

    if (
      !Number.isFinite(Number(data.baseLaborCost)) ||
      Number(data.baseLaborCost) < 0 ||
      !Number.isFinite(Number(data.partsCost)) ||
      Number(data.partsCost) < 0
    ) {
      const error = new Error(
        "Labor and parts costs must be valid non-negative numbers.",
      );

      error.statusCode = 400;
      throw error;
    }

    data.duration = Number(data.duration);
    data.baseLaborCost = Number(data.baseLaborCost);
    data.partsCost = Number(data.partsCost);

    try {
      const createdPackage = await ServicePackage.create(data);

      const servicePackage = await createdPackage.populate(
        "category",
        "name status",
      );

      res.status(201).json({
        success: true,
        message: "Service package created successfully.",
        data: { package: servicePackage },
      });
    } catch (error) {
      throw handleDuplicateError(error, "Service SKU");
    }
  },
);

export const updatePackage = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      const error = new Error("Invalid service package ID.");
      error.statusCode = 400;
      throw error;
    }

    let data = pickFields(req.body, packageFields);

    data = cleanStrings(data);
    data = normalizeCheckpoints(data);

    if (Object.keys(data).length === 0) {
      const error = new Error(
        "No service package fields provided.",
      );

      error.statusCode = 400;
      throw error;
    }

    validateRequired(data, Object.keys(data));

    if (data.category) {
      if (!mongoose.isValidObjectId(data.category)) {
        const error = new Error(
          "Please select a valid service category.",
        );

        error.statusCode = 400;
        throw error;
      }

      const categoryExists = await ServiceCategory.exists({
        _id: data.category,
      });

      if (!categoryExists) {
        const error = new Error(
          "The selected service category does not exist.",
        );

        error.statusCode = 400;
        throw error;
      }
    }

    if (
      data.duration !== undefined &&
      (!Number.isFinite(Number(data.duration)) ||
        Number(data.duration) < 1)
    ) {
      const error = new Error(
        "Duration must be at least 1 minute.",
      );

      error.statusCode = 400;
      throw error;
    }

    for (const field of ["baseLaborCost", "partsCost"]) {
      if (
        data[field] !== undefined &&
        (!Number.isFinite(Number(data[field])) ||
          Number(data[field]) < 0)
      ) {
        const error = new Error(
          `${field} must be a valid non-negative number.`,
        );

        error.statusCode = 400;
        throw error;
      }
    }

    if (data.duration !== undefined) {
      data.duration = Number(data.duration);
    }

    if (data.baseLaborCost !== undefined) {
      data.baseLaborCost = Number(data.baseLaborCost);
    }

    if (data.partsCost !== undefined) {
      data.partsCost = Number(data.partsCost);
    }

    try {
      const servicePackage =
        await ServicePackage.findByIdAndUpdate(
          id,
          { $set: data },
          {
            new: true,
            runValidators: true,
          },
        ).populate("category", "name status");

      if (!servicePackage) {
        const error = new Error(
          "Service package not found.",
        );

        error.statusCode = 404;
        throw error;
      }

      res.status(200).json({
        success: true,
        message: "Service package updated successfully.",
        data: { package: servicePackage },
      });
    } catch (error) {
      throw handleDuplicateError(error, "Service SKU");
    }
  },
);
