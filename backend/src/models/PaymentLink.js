const mongoose = require("mongoose");

const paymentLinkSchema = new mongoose.Schema(
  {
    paymentLinkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    shortUrl: {
      type: String,
      required: true,
    },

    student: {
      type: Number,
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
    },

    purpose: {
      type: String,
      required: true, // Admission Form Payment, Fee Payment, etc.
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("PaymentLink", paymentLinkSchema);
