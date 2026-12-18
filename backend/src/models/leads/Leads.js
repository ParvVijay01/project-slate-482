const mongoose = require("mongoose");

const leadsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contactNumber: {
      type: Number,
      required: true,
    },
    applicationNumber: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    rollNumber: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    dob: {
      type: Date,
      requiredd: true,
    },
    lastNeetScore: {
      type: Number,
      required: true,
    },
    expectedReNeetScore: {
      type: Number,
      required: true,
    },

    category: {
      type: String,
      required: true,
      enum: ["General", "OBC", "SC", "ST", "EWS"],
      default: "General",
    }
  },
  { timestamps: true },
);

module.exports = mongoose.model("Leads", leadsSchema);
