const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    dateIST: {
      type: String,
      required: true,
    },
    sentTo: {
      type: String,
      enum: [
        "STUDENTS",
        "TEACHERS",
        "EMPLOYEES",
        "ALL",
        "PARENTS",
        "PARENTS AND STUDENTS",
      ],
      default: "STUDENTS",
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    sheetRowCounts: {
      type: Number,
      required: true,
    },
    deliveryResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
  },

  { timestamps: true },
);

module.exports = mongoose.model("Messages", messageSchema);
