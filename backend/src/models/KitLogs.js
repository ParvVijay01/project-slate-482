// models/Kit.js
const mongoose = require("mongoose");

const kitLogsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, lowercase: true, trim: true, default: "-" },
    totalQty: {
      type: Number,
      required: true,
      default: 0,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      default: "N/A",
    },
    action: {
      type: String,
      enum: ["add", "remove", "add-to-set", "n/a", "return", "scrap"],
      default: "n/a",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("KitLogs", kitLogsSchema);
