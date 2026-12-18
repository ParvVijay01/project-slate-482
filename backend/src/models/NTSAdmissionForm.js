const mongoose = require("mongoose");
const Counter = require("./Counter");
const SessionYears = require("./SessionYears");

const nts_admission_form = new mongoose.Schema(
  {
    formNumber: {
      type: String,
      uppercase: true,
      trim: true,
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
    course: { type: String, default: "" },
    previousSchoolName: { type: String, default: "" },
    medium: {
      type: String,
      enum: ["english", "hindi", "combined"],
      default: "english",
      lowercase: true,
      trim: true,
    },

    DOB: { type: String, default: "" },
    board: { type: String, default: "" },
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
    emergencyContact: { type: String },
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
      type: String,
      required: true,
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
    },
  },
  { timestamps: true },
);

nts_admission_form.index(
  { mobileNumber: "text", sessionYear: "text" },
  { unique: true },
);
nts_admission_form.index({
  whatsAppNumber: "text",
  email: "text",
  "parent.fatherName": "text",
  "parent.motherName": "text",
  "parent.parentContact": "text",
  "parent.email": "text",
  "parent.parentWhatsapp": "text",
});

module.exports = mongoose.model("NTSAdmissionForm", nts_admission_form);
