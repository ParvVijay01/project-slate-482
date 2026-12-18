const mongoose = require("mongoose");

const pushNotificationSchema = new mongoose.Schema(
  {
    rollNo: {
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
    role: {
      type: String,
      enum: ["STUDENT", "TEACHER", "ADMIN", "SUPER_ADMIN", "EMPLOYEE"],
      default: "STUDENT",
    },
    notificationToken: {
      type: String,
      required: true,
    },
    deviceType: {
      type: String,
      enum: ["ANDROID", "IOS", "WEB"],
      required: true,
      default: "ANDROID",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model(
  "PushNotificationsDevices",
  pushNotificationSchema,
);
