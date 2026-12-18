const mongoose = require("mongoose");
const { parseDate, getCurrentDateIST } = require("../helper/RollNumber");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, lowercase: true, trim: true },
    rollNo: { type: Number, required: true, unique: true },
    formNumber: { type: Number, required: true, default: 0 },
    class: {
      type: String,
      required: true,
      default: "N/A",
      lowercase: true,
      trim: true,
    },
    previousSchoolName: { type: String, default: "" },
    medium: { type: String, default: "", lowercase: true, trim: true },
    board: { type: String, default: "" },
    DOB: { type: String, default: "" },
    gender: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      enum: ["MALE", "FEMALE", "OTHER"],
      default: "MALE",
    },
    category: { type: String, default: "" },
    course: { type: String, default: "", lowercase: true, trim: true },
    state: { type: String, default: "" },
    city: { type: String, default: "" },
    district: { type: String, default: "" },
    rollNoSuffix: { type: String, default: "NA" },
    pinCode: { type: String, default: "" },
    currentAddress: { type: String, default: "" },
    permanentAddress: { type: String, default: "" },
    mobileNumber: { type: String, required: true },
    whatsAppNumber: { type: String, required: true, default: "9999999999" },
    email: { type: String },
    tShirtSize: { type: String, default: "" },
    howDidYouHearAboutUs: { type: String, default: "" },
    programmeName: { type: String, default: "", lowercase: true },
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

    parent: {
      occupation: { type: String, default: "" },
      fatherName: { type: String, default: "" },
      motherName: { type: String, default: "" },
      parentContact: { type: String, required: true },
      email: { type: String, default: "" },
      parentWhatsapp: { type: String, default: "" },
    },
    examCenter: {
      address: { type: String, default: "" },
      city: { type: String, default: "", trim: true, lowercase: true },
    },

    image: {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
    },
    batch: {
      type: String,
      uppercase: true,
      trim: true,
      default: "N/A",
    },
    sessionYear: {
      type: String,
      lowercase: true,
      trim: true,
    },
    phone: { type: String },
    status: {
      type: String,
      enum: ["ACTIVE", "ADMISSION_CANCELLED"],
      default: "ACTIVE",
    },
    kit: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Kit",
      },
    ],
    idCard: {
      type: Boolean,
      default: false,
    },
    kits: [
      {
        _id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Kit",
          required: true,
        },
        qty: {
          type: Number,
          required: true,
          // min: 1,
        },
        date: {
          type: Date,
          default: Date.now(),
        },
        distributedBy: {
          type: String,
          default: "SYSTEM",
        },

        SUBKITS: [
          {
            _id: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "SubKits",
              required: true,
            },
            qty: {
              type: Number,
              required: true,
              min: 1,
            },
            distributedBy: {
              type: String,
              default: "SYSTEM",
            },
            date: {
              type: Date,
              default: Date.now(),
            },
          },
        ],
      },
      // },
    ],
    temporaryCenter: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Student", studentSchema);
