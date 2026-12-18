// models/Kit.js
const mongoose = require("mongoose");

const subKitSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },
    totalQty: {
      type: Number,
      required: true,
      default: 0,
    },
    parentKit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Kit",
    },
    priority: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("SubKits", subKitSchema);
