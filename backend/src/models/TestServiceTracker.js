const mongoose = require("mongoose");

const testServiceTrackerSchema = new mongoose.Schema({
  testName: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    unique: true,
  },
  smsSent: {
    type: Boolean,
    required: true,
    default: false,
  },
  detailedAnalysisUploaded: {
    type: Boolean,
    required: true,
    default: false,
  },
});

module.exports = mongoose.model("TestServiceTracker", testServiceTrackerSchema);
