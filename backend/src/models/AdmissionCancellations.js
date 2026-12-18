const mongoose = require("mongoose");

const admissionCancelSchema = new mongoose.Schema(
  {
    rollNumber: {
      type: Number,
      unique: true,
      required: true,
    },
    name: {
      type: String,
      required: true,
      default: "N/A",
    },
    batch: {
      type: String,
      required: true,
      default: "N/A",
      uppercase: true,
    },
    sessionYear: {
      type: String,
      required: true,
      default: "N/A",
    },
    course: {
      type: String,
      required: true,
      default: "N/A",
    },

    reason: {
      type: String,
      required: true,
      default: "N/A",
    },
    cancellationRequesDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    cancellationProcessDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    admissionCancelled: {
      type: Boolean,
      default: false,
    },
    cancellationRequestApprovedBy: {
      type: String,
      default: "N/A",
    },
    bankDetails: {
      accountNumber: {
        type: String,
        default: "N/A",
      },
      ifscCode: {
        type: String,
        default: "N/A",
      },
      accountHolderName: {
        type: String,
        default: "N/A",
      },
      bankName: {
        type: String,
        default: "N/A",
      },
    },
    refundDetails: {
      refundAmount: {
        type: Number,
        default: 0,
      },
      refundAccepted: {
        type: Boolean,
        default: false,
      },
      refundProcessed: {
        type: Boolean,
        default: false,
      },
      refundApprovedBy: {
        type: String,
        default: "N/A",
      },
      refundRequestDate: {
        type: Date,
        default: Date.now,
      },
      refundAcceptenceDate: {
        type: Date,
        default: Date.now,
      },
      refundProcessedDate: {
        type: Date,
        default: Date.now,
      },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model(
  "AdmissionCancellations",
  admissionCancelSchema,
);
