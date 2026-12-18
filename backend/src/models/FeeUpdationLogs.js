// models/Kit.js
const mongoose = require("mongoose");

const feeUpdationLogs = new mongoose.Schema(
  {
    updatedBy: String,
    operation: {
      type: String,
      enum: ["UPDATING", "ADDING", "DELETE"],
      default: "INCREMENT",
    },
    description: {
      type: String,
      default: "",
    },
    date: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("FeeUpdationLogs", feeUpdationLogs);
