const { default: mongoose } = require("mongoose");

const attendanceRegularzationSchema = new mongoose.Schema(
  {
    emp_id: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    emp_name: {
      type: String,
      required: true,
      trim: true,
    },
    inTime: {
      type: String, // If storing as string like "09:00 AM"
      default: "N/A",
    },
    outTime: {
      type: String,
      default: "N/A",
    },
    workingHours: {
      type: Number,
      default: 480, // minutes
    },
    presentStatus: {
      type: String,
      enum: [
        "P", // present
        "A", // absent
        "OD", // out duty
        "WO", // week off
        "HO", // holyday
        "HD", // undefined half day yet to regularize
        "HDPL", // halfday paid leave
        "HDUPL", // halday unpaid leave
        "PL", // paid leave
        "UPL", // unpaid leave
        "AB/SH", // absent second half
        "AB/FH", // absend first half
        "MIS", // absend first half
        "WFH", // absend first half
      ],
      default: "P",
    },
    lateComming: {
      type: Number,
      default: 0, // minutes
    },
    earlyDeparture: {
      type: Number,
      default: 0, // minutes
    },
    lateDeparture: {
      type: Number,
      default: 0, // minutes
    },
    earlyComming: {
      type: Number,
      default: 0, // minutes
    },
    totalAdjustableTime: {
      type: Number,
      default: 0, // minutes
    },
    date: {
      type: Date,
      required: true,
    },

    reason: {
      type: String,
      default: "",
    },
    updatedby: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model(
  "AttendanceRegularization",
  attendanceRegularzationSchema,
);
