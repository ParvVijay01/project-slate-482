// models/Kit.js
const mongoose = require("mongoose");

const greenCardsSchema = new mongoose.Schema(
  {
    rollNo: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    isPrinted: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      default: "bg-green-500",
    },
    allowedFor: {
      type: String,
      enum: ["ID_CARD", "KITS"],
      default: "ID_CARD",
      required: true,
      uppercase: true,
      trim: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("GreenCards", greenCardsSchema);
