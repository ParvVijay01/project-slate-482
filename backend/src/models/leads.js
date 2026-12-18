const mongoose = require("mongoose");

const leadsSchema = new mongoose.Schema(
  {
    studentName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      unique: true,
    },
    parentPhoneNumber: {
      type: String,
    },
    class: {
      type: String,
      required: true,
    },
    state: {
      type: String,
    },
    currentCoaching: {
      type: String,
    },
    enuriyFor: {
      type: String,
      required: true,
    },
    callingRemark: {
      type: String,
      required: true,
    },
    executiveName: {
      type: String,
      required: true,
    },
    remark: {
      type: String,
    },
    status: {
      type: String,
      enum: ["NEW", "CONTACTED", "INTERESTED", "NOT_INTERESTED"],
      default: "NEW",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Leads", leadsSchema);
