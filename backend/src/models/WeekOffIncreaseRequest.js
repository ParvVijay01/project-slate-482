const mongoose = require("mongoose");

const weekOffIncSchema = new mongoose.Schema(
  {
    emp_id: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    reporting_manager_id: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    reason: {
      type: String,
      required: true,
    },
    noOfDays: {
      type: Number,
      required: true,
    },
    attendance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EmployeeAttendance",
      required: true,
    },
    status: {
      type: String,
      enum: ["APPROVED", "PENDING", "REJECTED"],
      default: "PENDING",
    },
  },
  { timestamps: true },
);

weekOffIncSchema.index({
  emp_id: "text",
  reporting_manager_id: "text",
  createdAt: -1,
});

module.exports = mongoose.model("WeekOffIncreaseRequest", weekOffIncSchema);
