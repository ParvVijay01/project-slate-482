const mongoose = require("mongoose");

const cwsatSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, default: "N/A" },
    mobileNumber: { type: String, required: true },
    cwsatFormNumber: { type: String, required: true, unique: true },
    fatherName: { type: String, required: true },
    motherName: { type: String },
    address: { type: String, required: true },
    sessionYear: { type: String, required: true },
    mail: { type: String, required: true },
    counselor: { type: String, default: "N/A" },
    targetClass: {
      type: String,
      uppercase: true,
    },
    image: {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
    },
    isDiscountAvailed: {
      type: Boolean,
      default: false,
    },
    isVerified: { type: Boolean, default: false },
    feesStatus: {
      type: String,
      enum: [
        "PAID",
        "UNPAID",
        "PENDING_CONFIRMATION",
        "FAILED",
        "AUTHORIZED",
        "PENDING_OFFLINE_VERIFICATION",
      ],
      default: "UNPAID",
    },
    payment: {
      amount: { type: Number },
      mode: { type: String },
      dateOfReceipt: { type: Date },
      receiptNumber: { type: String },
      UTR: { type: String, default: "" },
      GST_INFO: {
        CGST: { type: Number, default: 0 },
        SGST: { type: Number, default: 0 },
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
    dateOfFormSubmission: {
      type: Date,
      default: Date.now, // CORRECT
    },
    dateOfTest: {
      type: Date,
    },
    timeOfTest: { type: String }, // example: "10:30:45"

    centerAllocated: {
      type: String,
      default: "Sophian Kids School, Kunhadi, Kota, Rajasthan",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("CWSAT", cwsatSchema);
