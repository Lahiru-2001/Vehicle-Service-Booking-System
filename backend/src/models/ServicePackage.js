
import mongoose from "mongoose";

const checkpointSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
  },
  {
    _id: false,
  },
);

const servicePackageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: 50,
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCategory",
      required: true,
      index: true,
    },

    bayType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    duration: {
      type: Number,
      required: true,
      min: 1,
    },

    baseLaborCost: {
      type: Number,
      required: true,
      min: 0,
    },

    partsCost: {
      type: Number,
      required: true,
      min: 0,
    },

    certification: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },

    checkpoints: {
      type: [checkpointSchema],
      validate: {
        validator: (value) =>
          Array.isArray(value) && value.length > 0,
        message: "At least one checkpoint is required.",
      },
    },

    status: {
      type: String,
      enum: ["Active", "Inactive", "Draft"],
      default: "Active",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.models.ServicePackage ||
  mongoose.model("ServicePackage", servicePackageSchema);
