const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    emp_id: {
      type: String,
      required: true,
      default: "N/A",
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: [
        "SUPER_ADMIN",
        "ACCOUNTS",
        "ADMIN",
        "FRONTDESK",
        "TEACHER",
        "STORE",
        "STORE_ADMIN",
        "STORE_SUB_ADMIN",
        "SUB_ACCOUNTS",
        "ID_CARD",
        "TEST_ADMIN",
        "EMPLOYEE",
        "BD_TEAM_MAMANGER",
        "BD_TEAM_MEMBER",
        "BUILDING_MANAGER",
        "BUILDING_INCHARGE",
        "DTP_MANAGER",
        "PDF",
      ],
      required: true,
      default: "TEACHER",
    },
    designation: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: "N/A",
    },

    documents: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Documents",
      default: null,
    },

    // update independently
    totalLeaves: {
      type: Number,
      required: true,
      default: 24,
    },
    leavesTaken: {
      type: Number,
      required: true,
      default: 0,
    },
    leavesRemaining: {
      type: Number,
      required: true,
      default: 0,
    },
    availableWeekOff: {
      type: Number,
      default: 0,
    },

    reportingManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    shiftDetails: {
      shiftTiming: {
        type: String,
        enum: ["MS", "ES", "GS", "AS", "NS", "VS", "OTHER", "WFH"], // variable shift
        default: "GS",
        uppercase: true,
      },
      shiftStart: {
        type: String,
        default: "N/A",
      },
      shiftEnd: { type: String, default: "N/A" },
      workingHours: {
        type: Number,
        default: 8,
      },
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    counterNumber: {
      type: Number,
      required: true,
      default: -1,
    },
    image: {
      public_id: { type: String, default: "" },
      url: { type: String, default: "" },
    },

    phone: { type: String, trim: true, unique: true, required: true },
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
      },
    ],
    isEmployee: {
      type: Boolean,
      default: false,
    },
    DFSC: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: "N/A",
    },
    weekoff: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

module.exports = mongoose.model("User", userSchema);
