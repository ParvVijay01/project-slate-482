const mongoose = require("mongoose");

const centerChangeSchema = new mongoose.Schema(
  {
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
    current_center: {
      type: String,
      default: "CW_TEAM",
    },
    new_center: {
      type: String,
      default: "CW_TEAM",
    },
    no_of_test: {
      type: Number,
      default: 1,
    },
    expireAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);
module.exports = mongoose.model("CenterChange", centerChangeSchema);
