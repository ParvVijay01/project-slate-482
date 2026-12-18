const mongoose = require("mongoose");

const pushNotificationHistorySchema = new mongoose.Schema(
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
    result: {
      failed: { type: mongoose.Schema.Types.Mixed },
      totalNotificationsDetected: {
        type: Number,
        required: true,
      },
      totalNotificationsSent: {
        type: Number,
        required: true,
      },
      totalNotificationsFailed: {
        type: Number,
        required: true,
      },
    },
    remark: {
      type: String,
    },
    status: {
      type: String,
      enum: ["SUCCESS", "FAILED"],
      default: "SUCCESS",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model(
  "PushNotificationHistory",
  pushNotificationHistorySchema,
);
