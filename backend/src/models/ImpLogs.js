// models/Kit.js
const mongoose = require("mongoose");

const logsSchema = new mongoose.Schema(
  {
    generatedIn: String,
    generatedFor: String, // <- ADD THIS
    message: String,
    logObject: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

module.exports = mongoose.model("ImpLogs", logsSchema);
