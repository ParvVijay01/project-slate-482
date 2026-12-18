// models/Fee.js
const mongoose = require("mongoose");
const AutoIncrement = require("mongoose-sequence")(mongoose);

const feeSchema = new mongoose.Schema(
  {
    studentRollNo: {
      type: Number,
      required: true,
      unique: true,
    },
    totalFees: { type: Number, required: true, default: 0 },
    discount: { type: Number, default: 0 },
    baseDiscount: { type: Number, default: 0 },
    cwsat: {
      rollNumber: { type: String, default: "-" },
      marks: { type: Number, default: 0 },
      amount: { type: Number, default: 0 },
    },
    one_time_pay_discount: {
      approver: { type: String, default: "-" },
      amount: { type: Number, default: 0 },
    },
    other_discount: {
      approver: { type: String, default: "-" },
      amount: { type: Number, default: 0 },
      reason: { type: String, default: "-" },
      references: { type: String, default: "-" },
    },
    finalFees: { type: Number, required: true, default: 0 },
    approvedBy: { type: String, default: "" },
    sessionYear: {
      type: String,
      default: "",
    },

    paidAmount: { type: Number, default: 0 },
    dueDate: { type: Date },
    pendingAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["PAID", "UNPAID", "PARTIAL", "REFUND"],
      default: "UNPAID",
    },
    remarks: {
      type: String,
      trim: true,
      lowercase: true,
      default: "na",
    },
    installments: {
      regAmount: {
        amount: { type: Number },
        dueDate: { type: Date },
        remark: { type: String, default: "-" },
      },
      first: {
        amount: { type: Number },
        dueDate: { type: Date },
        remark: { type: String, default: "" },
        paid: { type: Boolean, default: false },
      },
      second: {
        amount: { type: Number },
        dueDate: { type: Date },
        remark: { type: String, default: "" },
        paid: { type: Boolean, default: false },
      },
    },
    updatedBy: {
      type: String,
      default: "",
    },
    submissions: [
      {
        amount: { type: Number },
        mode: { type: String },
        dateOfReceipt: { type: Date },
        receiptNumber: { type: String },
        UTR: { type: String, default: "" },
        remark: { type: String, default: "" },
        orderId: String,
        paymentId: String,
        signature: String,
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
        updatedBy: {
          type: String,
          default: "",
        },
        dateTimeIST: {
          type: String,
          default: "",
        },
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Fee", feeSchema);
