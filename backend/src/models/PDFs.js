const mongoose = require("mongoose");

const pdfUploadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Phase name is required"],
      trim: true,
      lowercase: true,
      minlength: [2, "Phase name must be at least 2 characters"],
      maxlength: [100, "Phase name must not exceed 100 characters"],
    },

    pdfCode: {
      type: Number,
      required: true,
    },
    pdf_type: {
      type: String,
      enum: ["NOTES", "EXAM_PAPER", "SCHEDULE", "NOTICE", "OTHER"],
      default: "SCHEDULE",
    },
    validityFrom: {
      type: Date,
      required: true,
      default: Date.now,
    },
    validTill: {
      type: Date,
      required: true,
      default: Date.now,
    },
    course: [
      {
        type: String,
        enum: ["nurture", "enthuse", "achiever", "nts", "employee"],
        default: "achiever",
        required: [true, "Course is required"],
      },
    ],

    batches: [
      {
        type: String,
        default: ["employee"],
        lowercase: true,
        trim: true,
        required: [true, "batch is required"],
      },
    ],

    pdf_link: {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
    },
    solution_and_answer_key: {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("PDFs", pdfUploadSchema);
