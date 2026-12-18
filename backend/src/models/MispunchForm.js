const mongoose = require("mongoose");

const misPunchFormSchema = new mongoose.Schema(
  {
    emp_id: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    dateOfApplication: {
      type: Date,
      default: Date.now,
    },
    dateOfmisPunch: {
      type: Date,
      default: Date.now,
    },
    inTime: {
      time: {
        type: String,
        required: true,
        trim: true,
      },
      meridiem: {
        type: String,
        required: true,
        enum: ["AM", "PM"],
        trim: true,
        default: "AM",
        uppercase: true,
      },
    },
    outTime: {
      time: {
        type: String,
        required: true,
        trim: true,
      },
      meridiem: {
        type: String,
        required: true,
        enum: ["AM", "PM"],
        trim: true,
        default: "AM",
        uppercase: true,
      },
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    remark: {
      type: String,
      default: "N/A",
    },
  },
  { timestamps: true },
);

misPunchFormSchema.index({ emp_id: 1, dateOfmisPunch: 1 });

module.exports = mongoose.model("MispunchForm", misPunchFormSchema);
