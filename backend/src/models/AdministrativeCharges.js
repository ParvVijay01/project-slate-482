const mongoose = require("mongoose");

const administrativeChargesSchema = new mongoose.Schema(
  {
    rollNo: { type: Number, required: true },
    qrCodeNumber: { type: Number, required: true, unique: true },
    name: { type: String, required: true, lowercase: true, trim: true },
    address: { type: String, required: true },
    mobileNumber: { type: String, required: true },
    course: { type: String, default: "", lowercase: true, trim: true },
    qrUsed: { type: String, default: "" },
    chargedFor: { type: String, default: "" },
    paymentStatus: {
      type: String,
      enum: ["PENDING_CONFIRMATION", "PAID", "FAILED"],
      default: "PENDING_CONFIRMATION",
    },
    payment: {
      amount: { type: Number },
      mode: { type: String },
      dateOfReceipt: { type: Date },
      receiptNumber: { type: String },
      UTR: { type: String, default: "" },
      updatedBy: {
        type: String,
        default: "SYSTEM",
      },
      GST_INFO: {
        CGST: { type: Number, default: 0 },
        SGST: { type: Number, default: 0 },
        IGST: { type: Number, default: 0 },
        TAXABLE_VALUE: { type: Number, default: 0 },
        TOTAL_AMT_BF_TAX: { type: Number, default: 0 },
      },
      razorpay: {
        orderId: String,
        paymentId: String,
        signature: String,
        rzp_status: String,
      },
    },
    dateAndTimeIST: {
      type: String,
      default: "", // CORRECT
    },
  },
  { timestamps: true },
);

administrativeChargesSchema.index({
  rollNo: 1,
});

administrativeChargesSchema.index({
  paymentStatus: 1,
});

administrativeChargesSchema.index({
  mobileNumber: 1,
});

administrativeChargesSchema.index({
  course: 1,
});

administrativeChargesSchema.index({
  chargedFor: 1,
});

administrativeChargesSchema.index({
  createdAt: -1,
});

module.exports = mongoose.model(
  "AdministrativeCharges",
  administrativeChargesSchema,
);
