const mongoose = require("mongoose");

const notificationCenterSchema = new mongoose.Schema(
  {
    dateTimeIST: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    sessionYear: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      default: "CW_TEAM",
    },
    course: {
      type: String,
      lowercase: true,
      trim: true,
      default: "CW_TEAM",
    },
    batch: {
      type: String,
      lowercase: true,
      trim: true,
      default: "CW_TEAM",
    },
    priority: {
      type: Number,
      enum: [1, 5, 10], // 1 lowest , 5 medium , 10 maximum priority
      default: 1,
    },
    expireAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      index: { expires: 0 },
    },
  },
  { timestamps: true },
);
module.exports = mongoose.model("NotificationCenter", notificationCenterSchema);
