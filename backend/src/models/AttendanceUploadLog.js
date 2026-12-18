const mongoose = require("mongoose");

const attendanceUploadLogSchema = new mongoose.Schema(
  {
    jobName: {
      type: String,
      required: true,
      trim: true,
    },
    groupLabel: {
      type: String,
      required: true,
      trim: true,
    },
    rollRangeStart: {
      type: Number,
      required: true,
    },
    rollRangeEnd: {
      type: Number,
      required: true,
    },
    jobDate: {
      type: Date,
      required: true,
    },
    startTimeIST: {
      type: String,
    },
    endTimeIST: {
      type: String,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["STARTED", "COMPLETED", "FAILED"],
      default: "STARTED",
    },
    summary: {
      totalFetched: { type: Number, default: 0 },
      totalUpserted: { type: Number, default: 0 },
      totalSkippedNonPresent: { type: Number, default: 0 },
      totalErrors: { type: Number, default: 0 },
    },
    errors: [
      {
        type: { type: String }, // "BATCH_ERROR", "DB_ERROR", "PARSE_ERROR", "FATAL_ERROR"
        rollNo: { type: String, default: "" },
        batchRange: { type: String, default: "" },
        message: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("AttendanceUploadLog", attendanceUploadLogSchema);
