const mongoose = require("mongoose");

const refundSchema = new mongoose.Schema(
  {
    rollNumber: {
      type: Number,
      required: true,
      unique: true,
    },

    refundAmount: {
      type: Number,
      required: true,
      min: [0, "Refund amount cannot be negative"],
    },

    reason: {
      type: String,
      trim: true,
      required: true,
      default: "N/A",
    },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "PROCESSED"],
      default: "PENDING",
    },
    approvedBy: {
      type: String,
      trim: true,
      required: true,
      default: "N/A",
    },

    submission: {
      mode: { type: String },
      refundDate: { type: Date },
      receiptNumber: { type: String },
      UTR: { type: String, default: "" },
      transactionId: { type: String, default: "" },
      bankDetails: {
        accountHolderName: { type: String, lowercase: true, trim: true },
        accountNumber: { type: String, lowercase: true, trim: true },
        IFSC: { type: String, lowercase: true, trim: true },
      },
    },

    isAutoRefund: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Refund", refundSchema);
