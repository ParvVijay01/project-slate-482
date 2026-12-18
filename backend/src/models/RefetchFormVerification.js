const mongoose = require("mongoose");

const RefetchFormVerificationSchema = new mongoose.Schema({
  first_number: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  second_number: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  formNumber: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  code: {
    type: Number,
    required: true,
    lowercase: true,
    trim: true,
  },
  isUsed: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: "15m", // Document will be removed after 1 hour
  },
});

module.exports = mongoose.model(
  "RefetchFormVerification",
  RefetchFormVerificationSchema,
);
