const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Course name is required"],
      trim: true,
      lowercase: true,
      unique: true,
      minlength: [2, "Course name must be at least 2 characters"],
      maxlength: [100, "Course name must not exceed 100 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description must not exceed 500 characters"],
      default: "",
    },

    enrollmentYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SessionYears",
      default: null,
    },
    rollNoStart: {
      type: Number,
      default: 100000,
      min: [0, "Roll number start cannot be negative"],
    },
    medium: {
      type: String,
      enum: ["english", "hindi", "english + hindi"],
      default: "english",
    },
    isMediumSpecific: {
      type: Boolean,
      default: true,
    },
    boardSpecific: {
      type: Boolean,
      default: true,
    },
    batches: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Batch",
        default: null,
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Courses", courseSchema);
