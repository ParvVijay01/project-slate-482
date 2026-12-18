const mongoose = require("mongoose");
const Counter = require("./Counter");
const SessionYears = require("./SessionYears");

const admissionRequests = new mongoose.Schema(
  {
    formNumber: {
      type: Number,
      unique: true,
    },
    name: { type: String, required: true, lowercase: true, trim: true },
    class: {
      type: String,
      required: true,
      default: "N/A",
      lowercase: true,
      trim: true,
    },
    previousSchoolName: { type: String, default: "" },
    medium: {
      type: String,
      enum: ["english", "hindi", "combined"],
      default: "english",
      lowercase: true,
      trim: true,
    },
    batchTiming: {
      type: String,
      enum: ["morning", "evening"],
      default: "evening",
      lowercase: true,
      trim: true,
    },

    DOB: { type: String, default: "" },
    board: { type: String, default: "" },
    course: { type: String, default: "" },
    gender: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      enum: ["MALE", "FEMALE", "OTHER"],
      default: "MALE",
    },
    category: { type: String, default: "" },
    state: { type: String, default: "" },
    city: { type: String, default: "" },
    district: { type: String, default: "" },
    pinCode: { type: String, default: "" },
    permanentAddress: { type: String, default: "" },
    currentAddress: { type: String, default: "" },
    mobileNumber: { type: String, required: true },
    whatsAppNumber: { type: String, required: true },
    email: { type: String },
    tShirtSize: { type: String, default: "" },
    howDidYouHearAboutUs: { type: String, default: "" },
    programmeName: { type: String, default: "" },
    emergencyContact: { type: String },
    phaseid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Phases",
    },
    CWSAT: {
      isGiven: {
        type: Boolean,
        default: false,
      },
      percentage: {
        type: Number,
        default: 0,
      },
      scholarship: {
        type: Number,
        default: 0,
      },
      formNumber: {
        type: Number,
        default: 0,
      },
    },
    batch: {
      type: String,
      uppercase: true,
      trim: true,
      default: "N/A",
    },
    parent: {
      occupation: { type: String, default: "" },
      fatherName: { type: String, default: "" },
      motherName: { type: String, default: "" },
      parentContact: { type: String, required: true },
      email: { type: String, default: "" },
      parentWhatsapp: { type: String, default: "" },
    },

    image: {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
    },
    sessionYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SessionYears",
      required: true,
    },
    feesStatus: {
      type: String,
      enum: [
        "PAID",
        "UNPAID",
        "PENDING_CONFIRMATION",
        "FAILED",
        "AUTHORIZED",
        "PENDING_OFFLINE_VERIFICATION",
        "CANCELED",
      ],
      default: "UNPAID",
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
    date: {
      type: Date,
      default: Date.now, // CORRECT
    },
    counselorCode: {
      type: String,
      default: "CW00",
      trim: true,
      uppercase: true,
    },
    examCenter: {
      address: { type: String, default: "" },
      city: { type: String, default: "", trim: true, lowercase: true },
    },
    admissionStatus: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "INACTIVE",
    },
    // extra discount field
    one_time_pay_discount: {
      approver: { type: String, default: "-" },
      amount: { type: Number, default: 0 },
    },
    discount: {
      isAlreadyDiscounted: {
        type: Boolean,
        default: false,
      },
      amount: {
        type: Number,
        default: 0,
      },
      approvedby: {
        type: String,
        trim: true,
        lowercase: true,
        default: "na",
      },
      remarks: {
        type: String,
        trim: true,
        lowercase: true,
        default: "na",
      },
      references: { type: String, default: "-" },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("AdmissionRequests", admissionRequests);
