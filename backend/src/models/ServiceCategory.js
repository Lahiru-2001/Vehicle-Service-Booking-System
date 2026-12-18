
import mongoose from "mongoose";

const serviceCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      maxlength: 100,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    bayType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    icon: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    color: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.models.ServiceCategory ||
  mongoose.model("ServiceCategory", serviceCategorySchema);
