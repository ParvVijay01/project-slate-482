const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const leaveFormSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    leaveFrom: {
      type: Date,
      required: true,
    },
    leaveTo: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    typeOfLeave: {
      type: String,
      enum: [
        "CASUAL_LEAVE",
        "SICK_LEAVE",
        "EARNED_LEAVE",
        "EMERGENCY_LEAVE",
        "OTHER",
        "WEEK_OFF_LEAVE",
      ],
      required: true,
    },
    leaveApprovedBy: {
      type: String,
      required: true,
      default: "N/A",
    },
    leaveStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    chargeHandOverTo: {
      type: String,
      required: true,
      default: "N/A",
    },

    leaveTiming: {
      type: String,
      enum: [
        "FIRST_HALF_LEAVE",
        "SECOND_HALF_LEAVE",
        "FULL_DAY_LEAVE",
        "MULTI_DAY_LEAVE",
      ],
      default: "FULL_DAY_LEAVE",
    },

    leaveFlag: {
      type: String,
      enum: ["PAID_LEAVE", "UNPAID_LEAVE"],
      default: "PAID_LEAVE",
    },
    numberOfDays: {
      type: Number,
      required: true,
    },

    leaveApplicationDate: {
      type: Date,
      required: true,
    },
    leaveSanctionDate: {
      type: Date,
      default: null,
    },
    leaveSanctionReason: {
      type: String,
      default: "N/R",
    },
  },
  { timestamps: true, timeseries: true },
);

module.exports = mongoose.model("LeaveForm", leaveFormSchema);
