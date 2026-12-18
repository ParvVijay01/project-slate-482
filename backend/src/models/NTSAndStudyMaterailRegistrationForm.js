// models/Fee.js
const mongoose = require("mongoose");
// const AutoIncrement = require("mongoose-sequence")(mongoose);

const ntsAndStudymaterialSchema = new mongoose.Schema(
  {
    formNumber: {
      type: Number,
      unique: true,
    },
    rollNo: { type: Number, required: true, unique: true },
    name: { type: String, required: true, lowercase: true, trim: true },
    class: {
      type: String,
      required: true,
      default: "N/A",
      lowercase: true,
      trim: true,
    },
    currentCoaching: { type: String, default: "" },
    DOB: { type: String, default: "" },
    course: { type: String, default: "" },
    gender: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      enum: ["MALE", "FEMALE", "OTHER"],
      default: "MALE",
    },
    state: { type: String, default: "" },
    currentCity: { type: String, default: "" },
    permanentCity: { type: String, default: "" },
    pinCode: { type: String, default: "" },
    permanentAddress: { type: String, default: "" },
    currentAddress: { type: String, default: "" },
    mobileNumber: { type: String, required: true },
    whatsAppNumber: { type: String, required: true },
    email: { type: String },
    tShirtSize: { type: String, default: "" },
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
    examCenter: {
      address: { type: String, default: "" },
      city: { type: String, default: "", trim: true, lowercase: true },
    },
    date: {
      type: Date,
      default: Date.now, // CORRECT
    },

    enrollMentStatus: {
      type: String,
      enum: ["ENROLLED", "NOT_ENROLLED"],
      default: "NOT_ENROLLED",
    },
  },

  { timestamps: true },
);

module.exports = mongoose.model(
  "NTSAndStudyMaterailRegistrationForm",
  ntsAndStudymaterialSchema,
);
