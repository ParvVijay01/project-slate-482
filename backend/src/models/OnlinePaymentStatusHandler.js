// models/Fee.js
const mongoose = require("mongoose");
// const AutoIncrement = require("mongoose-sequence")(mongoose);

const onlinePaymentStatusHandlerSchema = new mongoose.Schema(
  {
    amount: { type: Number },
    rollNumber: { type: Number },
    receiptNumber: { type: String },
    UTR: { type: String, default: "" },
    orderId: String,
    paymentId: String,
    signature: String,
    paymentStatus: {
      type: String,
      enum: ["PAID", "FAILED", "PENDING_CONFIRMATION"],
      default: "PENDING_CONFIRMATION",
    },
    rzp_status: {
      type: String,
    },
  },

  { timestamps: true }
);

module.exports = mongoose.model(
  "OnlinePaymentStatusHandler",
  onlinePaymentStatusHandlerSchema
);
