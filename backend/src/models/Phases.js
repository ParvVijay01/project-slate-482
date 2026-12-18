const mongoose = require("mongoose");

const phaseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Phase name is required"],
      trim: true,
      lowercase: true,
      minlength: [2, "Phase name must be at least 2 characters"],
      maxlength: [100, "Phase name must not exceed 100 characters"],
    },

    sessionYear: {
      type: String,
      // required: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Courses",
      required: [true, "Course is required"],
    },

    batches: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Batch",
      },
    ],
    code: {
      type: Number,
      unique: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    feeDueDateMaxLimit: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

phaseSchema.index({ name: "text", startDate: "ascending" });
phaseSchema.index({ isActive: 1 });
phaseSchema.index({ startDate: 1 });
phaseSchema.index({ feeDueDateMaxLimit: 1 });

module.exports = mongoose.model("Phases", phaseSchema);
