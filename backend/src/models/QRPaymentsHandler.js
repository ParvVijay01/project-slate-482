// models/Fee.js
const mongoose = require("mongoose");
// const AutoIncrement = require("mongoose-sequence")(mongoose);

const qrPaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number },
    rollNumber: { type: Number },
    receiptNumber: { type: String },
    UTR: { type: String, default: "" },
    qrId: String,
    paymentId: String,
    signature: String,
    image: String,
    paymentStatus: {
      type: String,
      enum: ["PAID", "FAILED", "PENDING_CONFIRMATION"],
      default: "PENDING_CONFIRMATION",
    },
    rzp_status: {
      type: String,
    },
  },

  { timestamps: true },
);

module.exports = mongoose.model("QRPaymentsHandler", qrPaymentSchema);
