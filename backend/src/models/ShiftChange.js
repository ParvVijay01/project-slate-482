const mongoose = require("mongoose");

const shiftChangeSchema = new mongoose.Schema(
  {
    emp_id: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    shiftDetails: {
      shiftTiming: {
        type: String,
        enum: ["MS", "ES", "GS", "AS", "NS", "VS", "OTHER"],
        default: "GS",
        uppercase: true,
      },
      shiftStart: {
        type: String,
        default: "N/A",
      },
      shiftEnd: {
        type: String,
        default: "N/A",
      },
      workingHours: {
        type: Number,
        default: 8,
      },
      startDate: {
        type: Date,
        required: true,
      },
      endDate: {
        type: Date,
        required: true,
      },
    },
  },
  { timestamps: true },
);

// For employee + date-range queries
shiftChangeSchema.index({
  emp_id: 1,
  "shiftDetails.startDate": 1,
  "shiftDetails.endDate": 1,
});

module.exports = mongoose.model("ShiftChange", shiftChangeSchema);
